import { APP_CONFIG, type ThemeMode } from "../core/config.ts";
import { byId, qsa } from "../core/dom-helpers.ts";
import { t } from "../core/i18n.ts";
import { readStorage, writeStorage } from "../core/storage.ts";

export function getTheme(): ThemeMode {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function setTheme(theme: string, persist = true): void {
  const next: ThemeMode = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  const lightMode = next === "light";

  const setting = byId<HTMLInputElement>("theme");
  if (setting) setting.checked = lightMode;

  qsa<HTMLButtonElement>("[data-theme-toggle]").forEach((button) => {
    const label = lightMode ? t("theme.toDark") : t("theme.toLight");
    button.setAttribute("aria-label", label);
    button.title = label;
    const use = button.querySelector("use");
    if (use) use.setAttribute("href", lightMode ? "#i-moon" : "#i-sun");
  });

  if (persist) {
    writeStorage(APP_CONFIG.storageKeys.theme, next);
  }
}

export function toggleTheme(): void {
  setTheme(getTheme() === "dark" ? "light" : "dark");
}

export function syncThemeControls(): void {
  setTheme(getTheme(), false);
}

export function initThemeFeature(): void {
  const stored = readStorage(APP_CONFIG.storageKeys.theme);
  const prefersDark =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;

  const initialTheme: ThemeMode =
    stored === "dark" || stored === "light"
      ? stored
      : prefersDark
        ? "dark"
        : APP_CONFIG.defaultTheme;

  setTheme(initialTheme, false);

  byId<HTMLInputElement>("theme")?.addEventListener("change", (event) => {
    const target = event.target as HTMLInputElement;
    setTheme(target.checked ? "light" : "dark");
  });
}
