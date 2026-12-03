import { byId, qs, showToast } from "../core/dom-helpers.ts";
import { t } from "../core/i18n.ts";
import { assertRecord, toBooleanFlag, toSafeString } from "../core/transformers.ts";
import { mapApiErrorToI18nKey } from "../services/api-client.ts";
import type { SettingsAdapter } from "../services/contracts.ts";
import { integrationService } from "../services/integration.service.ts";
import { sessionService } from "../services/session.service.ts";

let settingsAdapter: SettingsAdapter | null = null;
let settingsListenersBound = false;

export function setSettingsAdapter(adapter: SettingsAdapter | null): void {
  settingsAdapter = adapter;
}

export function resetSettingsState(): void {
  setSettingsFeedback("");
  syncProfileFromSession();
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
    const raw = await settingsAdapter.getProfile();
    const rec = assertRecord(raw, "settings profile");
    const name = toSafeString(rec.name).trim();
    const email = toSafeString(rec.email).trim();
    const emailOnScanFinish = toBooleanFlag(rec.emailOnScanFinish, false);
    const emailOnCritical = toBooleanFlag(rec.emailOnCritical, false);

    const displayStrong = qs<HTMLElement>("[data-screen='settings'] .profile-row strong");
    const displayMail = qs<HTMLElement>("[data-screen='settings'] .profile-row .mail");
    const nameInput = byId<HTMLInputElement>("set-name");
    const emailInput = byId<HTMLInputElement>("set-email");
    const mailScan = byId<HTMLInputElement>("set-mail-scan");
    const mailCrit = byId<HTMLInputElement>("set-mail-crit");

    if (displayStrong && name) displayStrong.textContent = name;
    if (displayMail && email) displayMail.textContent = email;
    if (nameInput && name) nameInput.value = name;
    if (emailInput && email) emailInput.value = email;
    if (mailScan) mailScan.checked = emailOnScanFinish;
    if (mailCrit) mailCrit.checked = emailOnCritical;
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
      .then((rawUpdated) => {
        const updated = assertRecord(rawUpdated, "updated profile");
        const nextName = toSafeString(updated.name, name);
        const nextEmail = toSafeString(updated.email, email);
        const displayStrong = qs<HTMLElement>("[data-screen='settings'] .profile-row strong");
        const displayMail = qs<HTMLElement>("[data-screen='settings'] .profile-row .mail");
        if (displayStrong) displayStrong.textContent = nextName;
        if (displayMail) displayMail.textContent = nextEmail;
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
      .then((rawPrefs) => {
        assertRecord(rawPrefs, "notification prefs");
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

  if (!settingsListenersBound) {
    settingsListenersBound = true;
    sessionService.onSessionChange((state) => {
      if (state.isAuthenticated) {
        void loadSettingsProfile();
      } else {
        syncProfileFromSession();
      }
    });
  }

  syncProfileFromSession();
}
