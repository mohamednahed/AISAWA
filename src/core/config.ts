export type SupportedLang = "en" | "ar";
export type ThemeMode = "light" | "dark";

export type FeatureIntegrationKey =
  | "auth"
  | "dashboard"
  | "notifications"
  | "reports"
  | "assistant"
  | "uploads"
  | "history"
  | "settings";

export type RuntimeDataMode = "local-demo" | "api-connected";
export type ContractStatus = "PENDING_BACKEND_CONTRACT" | "CONFIRMED";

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
const normalizedBaseUrl = (env.VITE_API_BASE_URL ?? "").trim().replace(/\/+$/, "");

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
  apiBaseUrl: normalizedBaseUrl,
  requestTimeoutMs: 15000,
  uploadLimits: {
    allowedExtensions: [".py", ".js", ".jsx", ".ts"] as readonly string[],
    maxFileBytes: 2 * 1024 * 1024,
    maxFilesPerScan: 10,
  },
} as const;

export const API_INTEGRATION_CONFIG = {
  apiBaseUrl: normalizedBaseUrl,
  isBaseUrlConfigured: normalizedBaseUrl.length > 0,
  requestTimeoutMs: APP_CONFIG.requestTimeoutMs,
  // Auth mechanism (Bearer header vs HttpOnly session cookie + CSRF) is PENDING backend confirmation.
  authMechanismStatus: "PENDING" as const,
} as const;
