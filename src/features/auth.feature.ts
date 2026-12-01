import { APP_CONFIG } from "../core/config.ts";
import { EMAIL_RE, byId, qs, setButtonLoading, setFieldError, showToast } from "../core/dom-helpers.ts";
import { t } from "../core/i18n.ts";
import { show } from "../core/router.ts";
import { readStorage, removeStorage, writeStorage } from "../core/storage.ts";
import { sessionService } from "../services/session.service.ts";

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

export function initAuthFeature(): void {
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

  byId("signup-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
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

    if (!validName || !validEmail || !validPass || !validConfirm || !validTerms) return;

    const btn = byId<HTMLButtonElement>("su-submit-btn");
    if (!sessionService.isBackendAuthConfigured()) {
      sessionService.enterLocalDemoPreview(nameInput?.value.trim(), emailInput?.value.trim());
      showToast(t("auth.successSignup"), 3600);
      show("dashboard");
      return;
    }

    setButtonLoading(btn, true, t("auth.loadingCreating"));
  });

  byId("login-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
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

    if (!validEmail || !validPass || !emailInput) return;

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

    setButtonLoading(btn, true, t("auth.loadingSigning"));
  });

  byId("forgot-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const emailInput = byId<HTMLInputElement>("forgot-email");
    const emailErr = byId("forgot-email-err");
    const successAlert = byId("forgot-success");

    if (!setFieldError(emailInput, emailErr, !emailInput || !EMAIL_RE.test(emailInput.value.trim()) ? t("auth.errEmail") : "")) {
      return;
    }

    if (!sessionService.isBackendAuthConfigured()) {
      if (successAlert) successAlert.hidden = false;
      showToast(t("auth.resetSuccess"), 4000);
    }
  });

  const savedEmail = readStorage(APP_CONFIG.storageKeys.rememberEmail);
  if (savedEmail) {
    const loginEmail = byId<HTMLInputElement>("login-email");
    if (loginEmail) loginEmail.value = savedEmail;
  }

  sessionService.bindApiUnauthorizedHandler();
  sessionService.onSessionExpired(() => {
    showToast(t("err.sessionExpired"), 3800);
    show("login");
  });

  byId("logout-btn")?.addEventListener("click", () => {
    sessionService.clearSession();
    show("login");
  });
}
