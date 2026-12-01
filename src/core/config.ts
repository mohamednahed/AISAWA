export type SupportedLang = "en" | "ar";
export type ThemeMode = "light" | "dark";

export type ScreenId =
  | "landing"
  | "login"
  | "signup"
  | "dashboard"
  | "new-scan"
  | "progress"
  | "report"
  | "vulnerability"
  | "chat"
  | "history"
  | "notifications"
  | "settings";

export const APP_SCREENS = new Set<ScreenId>([
  "dashboard",
  "new-scan",
  "progress",
  "report",
  "vulnerability",
  "chat",
  "history",
  "notifications",
  "settings",
]);

export const PUBLIC_SCREENS = new Set<ScreenId>(["landing", "login", "signup"]);

export const SCREEN_TITLES: Record<ScreenId, string> = {
  landing: "meta.title",
  login: "nav.login",
  signup: "nav.signup",
  dashboard: "nav.dashboard",
  "new-scan": "nav.newScan",
  progress: "prog.title",
  report: "report.title",
  vulnerability: "find.sqli",
  chat: "chat.title",
  history: "nav.history",
  notifications: "nav.notifications",
  settings: "nav.settings",
};

export const NAV_PARENT_MAP: Partial<Record<ScreenId, ScreenId>> = {
  vulnerability: "report",
  progress: "new-scan",
};

const env = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env ?? {};

export const APP_CONFIG = {
  appName: "AISAWA",
  defaultLang: "en" as SupportedLang,
  supportedLangs: ["en", "ar"] as readonly SupportedLang[],
  defaultTheme: "light" as ThemeMode,
  storageKeys: {
    lang: "aisawa-lang",
    theme: "aisawa-theme",
    rememberEmail: "aisawa-remember-email",
  },
  // Populated externally when backend integration begins; never hardcoded or invented.
  apiBaseUrl: env.VITE_API_BASE_URL ?? "",
  requestTimeoutMs: 15000,
} as const;
