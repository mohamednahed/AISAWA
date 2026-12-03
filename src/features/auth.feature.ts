import { APP_CONFIG } from "../core/config.ts";
import { EMAIL_RE, byId, qs, setButtonLoading, setFieldError, showToast } from "../core/dom-helpers.ts";
import { t } from "../core/i18n.ts";
import { show } from "../core/router.ts";
import { readStorage, removeStorage, writeStorage } from "../core/storage.ts";
import { assertRecord, toSafeString } from "../core/transformers.ts";
import { apiClient, mapApiErrorToI18nKey } from "../services/api-client.ts";
import type { AuthAdapter } from "../services/contracts.ts";
import { sessionService, type FrontendUserSummary } from "../services/session.service.ts";

let authAdapter: AuthAdapter | null = null;
let isAuthSubmitting = false;

export function setAuthAdapter(adapter: AuthAdapter | null): void {
  authAdapter = adapter;
}

export function resetAuthState(): void {
  isAuthSubmitting = false;
}

function validateUserSummary(raw: unknown): FrontendUserSummary {
  const rec = assertRecord(raw, "user summary");
  const id = toSafeString(rec.id).trim();
  const email = toSafeString(rec.email).trim();
  const name = toSafeString(rec.name).trim();
  if (!id || !email) {
    throw assertRecord(null, "valid user id/email");
  }
  return { id, name: name || email, email };
}

export function checkPasswordStrength(val: string): number {
  if (!val) return 0;
  let score = 0;
  if (val.length >= 8) score++;
  if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score++;
  if (/[0-9]/.test(val) || /[^A-Za-z0-9]/.test(val)) score++;
  return score;
}

export function togglePasswordVisibility(pwToggle: HTMLElement): void {
  const targetId = pwToggle.dataset.togglePw;
  if (!targetId) return;
  const input = byId<HTMLInputElement>(targetId);
  if (!input) return;

  const isHidden = input.type === "password";
  input.type = isHidden ? "text" : "password";
  const useEl = pwToggle.querySelector("use");
  if (useEl) {
    useEl.setAttribute("href", isHidden ? "#i-eye-off" : "#i-eye");
  }
}

export function openForgotModal(): void {
  const modal = byId("forgot-modal");
  if (!modal) return;
  modal.hidden = false;
  setFieldError(byId("forgot-email"), byId("forgot-email-err"), "");
  const ok = byId("forgot-success");
  if (ok) ok.hidden = true;
  const fgEmail = byId<HTMLInputElement>("forgot-email");
  const lgEmail = byId<HTMLInputElement>("login-email");
  if (fgEmail && lgEmail && lgEmail.value) fgEmail.value = lgEmail.value;
}

export function closeForgotModal(): void {
  const modal = byId("forgot-modal");
  if (modal) modal.hidden = true;
}

export async function verifyInitialSession(): Promise<boolean> {
  if (!sessionService.isBackendAuthConfigured() || !authAdapter?.getCurrentSession) {
    return false;
  }
  try {
    const rawUser = await authAdapter.getCurrentSession();
    if (!rawUser) {
      sessionService.clearSession();
      return false;
    }
    const user = validateUserSummary(rawUser);
    sessionService.setAuthenticatedSession(user);
    return true;
  } catch {
    sessionService.clearSession();
    return false;
  }
}

export async function performLogout(onResetStores?: () => void): Promise<void> {
  apiClient.cancelAll();
  try {
    if (sessionService.isBackendAuthConfigured() && authAdapter?.logout) {
      await authAdapter.logout();
    }
  } catch {
    // Clear local session cleanly even if server session was already revoked.
  } finally {
    sessionService.clearSession();
    onResetStores?.();
    show("login");
  }
}

export function initAuthFeature(onResetStores?: () => void): void {
  const suPassInput = byId<HTMLInputElement>("su-pass");
  const suConfirmPassInput = byId<HTMLInputElement>("su-confirm-pass");
  const suTrack = qs<HTMLElement>(".pw-meter-track");
  const suPwTxt = byId("su-pw-txt");

  function updatePasswordStrength(): void {
    if (!suPassInput || !suTrack || !suPwTxt) return;
    const val = suPassInput.value;
    if (!val) {
      suTrack.dataset.strength = "0";
      suPwTxt.textContent = t("auth.pwHint");
      suPwTxt.style.color = "var(--muted)";
      return;
    }
    const score = checkPasswordStrength(val);
    suTrack.dataset.strength = String(score);
    if (score === 1) {
      suPwTxt.textContent = t("auth.pwWeak");
      suPwTxt.style.color = "var(--critical)";
    } else if (score === 2) {
      suPwTxt.textContent = t("auth.pwMedium");
      suPwTxt.style.color = "var(--high)";
    } else {
      suPwTxt.textContent = t("auth.pwStrong");
      suPwTxt.style.color = "var(--ok)";
    }
  }

  function validatePassMatch(): void {
    const errEl = byId("su-confirm-err");
    if (!errEl || !suConfirmPassInput) return;
    if (suConfirmPassInput.value && suPassInput && suConfirmPassInput.value !== suPassInput.value) {
      errEl.textContent = t("auth.errMatch");
      errEl.hidden = false;
      suConfirmPassInput.closest(".auth-input-wrap")?.classList.add("has-error");
    } else {
      errEl.hidden = true;
      suConfirmPassInput.closest(".auth-input-wrap")?.classList.remove("has-error");
    }
  }

  suPassInput?.addEventListener("input", () => {
    updatePasswordStrength();
    validatePassMatch();
  });
  suConfirmPassInput?.addEventListener("input", validatePassMatch);

  byId("signup-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (isAuthSubmitting) return;

    const nameInput = byId<HTMLInputElement>("su-name");
    const emailInput = byId<HTMLInputElement>("su-email");
    const passInput = byId<HTMLInputElement>("su-pass");
    const confirmInput = byId<HTMLInputElement>("su-confirm-pass");
    const termsCheckbox = byId<HTMLInputElement>("su-terms");

    const validName = setFieldError(
      nameInput,
      byId("su-name-err"),
      !nameInput || nameInput.value.trim().length < 2 ? t("auth.errName") : ""
    );
    const validEmail = setFieldError(
      emailInput,
      byId("su-email-err"),
      !emailInput || !EMAIL_RE.test(emailInput.value.trim()) ? t("auth.errEmail") : ""
    );
    const validPass = setFieldError(
      passInput,
      byId("su-pass-err"),
      !passInput || passInput.value.length < 8 ? t("auth.errPass") : ""
    );
    const validConfirm = setFieldError(
      confirmInput,
      byId("su-confirm-err"),
      !confirmInput || !confirmInput.value || confirmInput.value !== passInput?.value ? t("auth.errMatch") : ""
    );
    const validTerms = setFieldError(
      null,
      byId("su-terms-err"),
      termsCheckbox && !termsCheckbox.checked ? t("auth.errTerms") : ""
    );

    if (!validName || !validEmail || !validPass || !validConfirm || !validTerms || !nameInput || !emailInput || !passInput) {
      return;
    }

    const btn = byId<HTMLButtonElement>("su-submit-btn");
    if (!sessionService.isBackendAuthConfigured()) {
      sessionService.enterLocalDemoPreview(nameInput.value.trim(), emailInput.value.trim());
      showToast(t("auth.successSignup"), 3600);
      show("dashboard");
      return;
    }

    if (!authAdapter) {
      showToast(t("err.pendingContract"), 3600);
      return;
    }

    isAuthSubmitting = true;
    setButtonLoading(btn, true, t("auth.loadingCreating"));
    try {
      const resp = await authAdapter.signup({
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        password: passInput.value,
      });
      const data = assertRecord(resp, "signup response");
      if (data.requiresVerification) {
        showToast(t("auth.verifyRequired"), 4200);
        show("login");
        return;
      }
      const user = validateUserSummary(data.user);
      sessionService.setAuthenticatedSession(user);
      showToast(t("auth.apiSuccessSignup"), 3200);
      show("dashboard");
    } catch (error) {
      showToast(t(mapApiErrorToI18nKey(error)), 3800);
    } finally {
      isAuthSubmitting = false;
      setButtonLoading(btn, false, t("auth.signupSubmit"));
    }
  });

  byId("login-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (isAuthSubmitting) return;

    const emailInput = byId<HTMLInputElement>("login-email");
    const passInput = byId<HTMLInputElement>("login-pass");
    const rememberChk = byId<HTMLInputElement>("login-remember");

    const validEmail = setFieldError(
      emailInput,
      byId("login-email-err"),
      !emailInput || !EMAIL_RE.test(emailInput.value.trim()) ? t("auth.errEmail") : ""
    );
    const validPass = setFieldError(
      passInput,
      byId("login-pass-err"),
      !passInput || !passInput.value ? t("auth.errLoginPass") : ""
    );

    if (!validEmail || !validPass || !emailInput || !passInput) return;

    if (rememberChk?.checked) {
      writeStorage(APP_CONFIG.storageKeys.rememberEmail, emailInput.value.trim());
    } else {
      removeStorage(APP_CONFIG.storageKeys.rememberEmail);
    }

    const btn = byId<HTMLButtonElement>("login-submit-btn");
    if (!sessionService.isBackendAuthConfigured()) {
      sessionService.enterLocalDemoPreview(undefined, emailInput.value.trim());
      showToast(t("auth.successLogin"), 3600);
      show("dashboard");
      return;
    }

    if (!authAdapter) {
      showToast(t("err.pendingContract"), 3600);
      return;
    }

    isAuthSubmitting = true;
    setButtonLoading(btn, true, t("auth.loadingSigning"));
    try {
      const rawUser = await authAdapter.login({
        email: emailInput.value.trim(),
        password: passInput.value,
        rememberMe: Boolean(rememberChk?.checked),
      });
      const user = validateUserSummary(rawUser);
      passInput.value = "";
      sessionService.setAuthenticatedSession(user);
      showToast(t("auth.apiSuccessLogin"), 3200);
      show("dashboard");
    } catch (error) {
      showToast(t(mapApiErrorToI18nKey(error)), 3800);
    } finally {
      isAuthSubmitting = false;
      setButtonLoading(btn, false, t("auth.loginSubmit"));
    }
  });

  byId("forgot-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (isAuthSubmitting) return;

    const emailInput = byId<HTMLInputElement>("forgot-email");
    const emailErr = byId("forgot-email-err");
    const successAlert = byId("forgot-success");

    if (!setFieldError(emailInput, emailErr, !emailInput || !EMAIL_RE.test(emailInput.value.trim()) ? t("auth.errEmail") : "")) {
      return;
    }

    if (!sessionService.isBackendAuthConfigured()) {
      if (successAlert) successAlert.hidden = false;
      showToast(t("auth.resetSuccess"), 4000);
      return;
    }

    if (!authAdapter?.requestPasswordReset) {
      showToast(t("err.pendingContract"), 3600);
      return;
    }

    isAuthSubmitting = true;
    try {
      await authAdapter.requestPasswordReset(emailInput!.value.trim());
      if (successAlert) successAlert.hidden = false;
      showToast(t("auth.apiResetSuccess"), 3800);
    } catch (error) {
      showToast(t(mapApiErrorToI18nKey(error)), 3800);
    } finally {
      isAuthSubmitting = false;
    }
  });

  const savedEmail = readStorage(APP_CONFIG.storageKeys.rememberEmail);
  if (savedEmail) {
    const loginEmail = byId<HTMLInputElement>("login-email");
    if (loginEmail) loginEmail.value = savedEmail;
  }

  sessionService.bindApiUnauthorizedHandler();
  sessionService.onSessionExpired(() => {
    onResetStores?.();
    showToast(t("err.sessionExpired"), 3800);
    show("login");
  });

  byId("logout-btn")?.addEventListener("click", () => {
    void performLogout(onResetStores);
  });
}
