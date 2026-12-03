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
  verifyInitialSession,
} from "./features/index.ts";
import { sessionService } from "./services/session.service.ts";

async function bootstrap(): Promise<void> {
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

  if (sessionService.isBackendAuthConfigured()) {
    await verifyInitialSession();
  }

  show(getCurrentScreen());
}

void bootstrap();
