import { byId } from "../core/dom-helpers.ts";
import { getLang, setLang } from "../core/i18n.ts";
import { show } from "../core/router.ts";
import {
  closeForgotModal,
  initAuthFeature,
  openForgotModal,
  resetAuthState,
  togglePasswordVisibility,
  verifyInitialSession,
} from "./auth.feature.ts";
import { fillChatPrompt, initChatFeature, resetChatState, selectChatThread } from "./chat.feature.ts";
import { initDashboardFeature, resetDashboardState } from "./dashboard.feature.ts";
import { initHistoryFeature, resetHistoryState } from "./history.feature.ts";
import { initNotificationsFeature, resetNotificationsDemoState } from "./notifications.feature.ts";
import { getActiveFindingId, initReportFeature, resetReportState } from "./report.feature.ts";
import { initScanFeature, resetScanState } from "./scan.feature.ts";
import { initSettingsFeature, resetSettingsState } from "./settings.feature.ts";
import { initThemeFeature, toggleTheme } from "./theme.feature.ts";

let featuresInitialized = false;

export function resetAllUserStores(): void {
  resetAuthState();
  resetDashboardState();
  resetNotificationsDemoState();
  resetChatState();
  resetScanState();
  resetReportState();
  resetHistoryState();
  resetSettingsState();
}

export function initFeatures(): void {
  if (featuresInitialized) return;
  featuresInitialized = true;

  initThemeFeature();
  initAuthFeature(resetAllUserStores);
  initDashboardFeature();
  initReportFeature();
  initNotificationsFeature();
  initScanFeature();
  initChatFeature();
  initHistoryFeature();
  initSettingsFeature();

  byId<HTMLSelectElement>("lang")?.addEventListener("change", (event) => {
    const target = event.target as HTMLSelectElement;
    setLang(target.value);
  });

  document.addEventListener("click", (event) => {
    const target = event.target as HTMLElement | null;
    if (!target) return;

    if (target.closest("[data-theme-toggle]")) {
      toggleTheme();
      return;
    }

    const langBtn = target.closest<HTMLElement>("[data-lang]");
    if (langBtn?.dataset.lang) {
      setLang(langBtn.dataset.lang);
      return;
    }

    if (target.closest("[data-lang-toggle], #langBtn")) {
      setLang(getLang() === "ar" ? "en" : "ar");
      return;
    }

    const prompt = target.closest<HTMLElement>("[data-prompt]");
    if (prompt) {
      fillChatPrompt(prompt);
      return;
    }

    const pwToggle = target.closest<HTMLElement>("[data-toggle-pw]");
    if (pwToggle) {
      togglePasswordVisibility(pwToggle);
      return;
    }

    if (target.closest("#open-forgot-modal")) {
      openForgotModal();
      return;
    }

    if (target.closest("#close-forgot-modal") || target.id === "forgot-modal") {
      closeForgotModal();
      return;
    }

    const scroll = target.closest<HTMLElement>("[data-scroll]");
    if (scroll?.dataset.scroll) {
      show("landing");
      byId(scroll.dataset.scroll)?.scrollIntoView({ behavior: "smooth" });
      return;
    }

    const go = target.closest<HTMLElement>("[data-go]");
    if (!go?.dataset.go) return;
    event.preventDefault();

    if (go.dataset.go === "chat" && go.closest("[data-screen='vulnerability']")) {
      const activeId = getActiveFindingId();
      if (activeId) {
        void selectChatThread(activeId);
      }
    }

    show(go.dataset.go);
  });
}

export { verifyInitialSession };
export { syncChatLocale } from "./chat.feature.ts";
export { syncDashboardLocale } from "./dashboard.feature.ts";
export { syncHistoryLocale } from "./history.feature.ts";
export { updateNotificationStats } from "./notifications.feature.ts";
export { syncReportLocale } from "./report.feature.ts";
export { syncScanLocale } from "./scan.feature.ts";
export { syncThemeControls } from "./theme.feature.ts";
