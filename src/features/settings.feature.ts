import { byId, qs, showToast } from "../core/dom-helpers.ts";
import { t } from "../core/i18n.ts";
import { mapApiErrorToI18nKey } from "../services/api-client.ts";
import type { SettingsAdapter } from "../services/contracts.ts";
import { integrationService } from "../services/integration.service.ts";
import { sessionService } from "../services/session.service.ts";

let settingsAdapter: SettingsAdapter | null = null;

export function setSettingsAdapter(adapter: SettingsAdapter | null): void {
  settingsAdapter = adapter;
}

function setSettingsFeedback(message = "", isError = false): void {
  const box = byId("settings-status-box");
  if (!box) return;
  if (!message) {
    box.hidden = true;
    box.textContent = "";
    box.classList.remove("is-error");
    return;
  }
  box.textContent = message;
  box.classList.toggle("is-error", isError);
  box.hidden = false;
}

export function syncProfileFromSession(): void {
  const state = sessionService.getState();
  const user = state.user;
  if (!user) return;

  const displayStrong = qs<HTMLElement>("[data-screen='settings'] .profile-row strong");
  const displayMail = qs<HTMLElement>("[data-screen='settings'] .profile-row .mail");
  const nameInput = byId<HTMLInputElement>("set-name");
  const emailInput = byId<HTMLInputElement>("set-email");

  if (user.name) {
    if (displayStrong) displayStrong.textContent = user.name;
    if (nameInput) nameInput.value = user.name;
  }
  if (user.email) {
    if (displayMail) displayMail.textContent = user.email;
    if (emailInput) emailInput.value = user.email;
  }
}

export async function loadSettingsProfile(): Promise<void> {
  if (!settingsAdapter || !integrationService.isFeatureApiReady("settings")) {
    syncProfileFromSession();
    return;
  }

  try {
    const profile = await settingsAdapter.getProfile();
    const displayStrong = qs<HTMLElement>("[data-screen='settings'] .profile-row strong");
    const displayMail = qs<HTMLElement>("[data-screen='settings'] .profile-row .mail");
    const nameInput = byId<HTMLInputElement>("set-name");
    const emailInput = byId<HTMLInputElement>("set-email");
    const mailScan = byId<HTMLInputElement>("set-mail-scan");
    const mailCrit = byId<HTMLInputElement>("set-mail-crit");

    if (displayStrong) displayStrong.textContent = profile.name;
    if (displayMail) displayMail.textContent = profile.email;
    if (nameInput) nameInput.value = profile.name;
    if (emailInput) emailInput.value = profile.email;
    if (mailScan) mailScan.checked = profile.emailOnScanFinish;
    if (mailCrit) mailCrit.checked = profile.emailOnCritical;
    setSettingsFeedback("");
  } catch (error) {
    setSettingsFeedback(t(mapApiErrorToI18nKey(error)), true);
  }
}

export function initSettingsFeature(): void {
  byId("set-save-btn")?.addEventListener("click", () => {
    const name = byId<HTMLInputElement>("set-name")?.value.trim() ?? "";
    const email = byId<HTMLInputElement>("set-email")?.value.trim() ?? "";

    if (!settingsAdapter || !integrationService.isFeatureApiReady("settings")) {
      setSettingsFeedback(t("set.savePending"), false);
      showToast(t("set.savePending"), 3400);
      return;
    }

    void settingsAdapter
      .updateProfile({ name, email })
      .then((updated) => {
        const displayStrong = qs<HTMLElement>("[data-screen='settings'] .profile-row strong");
        const displayMail = qs<HTMLElement>("[data-screen='settings'] .profile-row .mail");
        if (displayStrong) displayStrong.textContent = updated.name;
        if (displayMail) displayMail.textContent = updated.email;
        setSettingsFeedback("", false);
      })
      .catch((error) => {
        setSettingsFeedback(t(mapApiErrorToI18nKey(error)), true);
      });
  });

  const handlePrefChange = (toggle: HTMLInputElement): void => {
    if (!settingsAdapter || !integrationService.isFeatureApiReady("settings")) {
      setSettingsFeedback(t("set.prefsPending"), false);
      return;
    }

    const emailOnScanFinish = byId<HTMLInputElement>("set-mail-scan")?.checked ?? false;
    const emailOnCritical = byId<HTMLInputElement>("set-mail-crit")?.checked ?? false;

    void settingsAdapter
      .updateNotificationPrefs({ emailOnScanFinish, emailOnCritical })
      .then(() => {
        setSettingsFeedback("", false);
      })
      .catch((error) => {
        toggle.checked = !toggle.checked;
        setSettingsFeedback(t(mapApiErrorToI18nKey(error)), true);
      });
  };

  byId<HTMLInputElement>("set-mail-scan")?.addEventListener("change", (event) => {
    handlePrefChange(event.target as HTMLInputElement);
  });
  byId<HTMLInputElement>("set-mail-crit")?.addEventListener("change", (event) => {
    handlePrefChange(event.target as HTMLInputElement);
  });

  sessionService.onSessionChange((state) => {
    if (state.isAuthenticated) {
      void loadSettingsProfile();
    } else {
      syncProfileFromSession();
    }
  });

  syncProfileFromSession();
}
