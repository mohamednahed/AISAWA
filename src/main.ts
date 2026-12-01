import { applyLang, onLanguageChange } from "./core/i18n.ts";
import { getCurrentScreen, initRouter, show } from "./core/router.ts";
import {
  initFeatures,
  syncChatLocale,
  syncDashboardLocale,
  syncHistoryLocale,
  syncReportLocale,
  syncScanLocale,
  syncThemeControls,
  updateNotificationStats,
} from "./features/index.ts";

function bootstrap(): void {
  onLanguageChange(() => {
    syncThemeControls();
    syncDashboardLocale();
    syncHistoryLocale();
    syncReportLocale();
    syncScanLocale();
    syncChatLocale();
    updateNotificationStats();
  });

  initFeatures();
  initRouter();
  applyLang();
  show(getCurrentScreen());
}

bootstrap();
