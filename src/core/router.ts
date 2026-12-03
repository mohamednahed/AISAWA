import { APP_SCREENS, NAV_PARENT_MAP, PUBLIC_SCREENS, SCREEN_TITLES, type ScreenId } from "./config.ts";
import { byId, qs, qsa } from "./dom-helpers.ts";
import { t } from "./i18n.ts";
import { apiClient } from "../services/api-client.ts";
import { integrationService } from "../services/integration.service.ts";
import { sessionService } from "../services/session.service.ts";

let routerInitialized = false;
const routeChangeListeners = new Set<(screen: ScreenId) => void>();

export function isValidScreen(view: string): view is ScreenId {
  return APP_SCREENS.has(view as ScreenId) || PUBLIC_SCREENS.has(view as ScreenId);
}

export function getCurrentScreen(): ScreenId {
  const hashView = window.location.hash.slice(1);
  return isValidScreen(hashView) ? hashView : "landing";
}

export function onRouteChange(listener: (screen: ScreenId) => void): () => void {
  routeChangeListeners.add(listener);
  return () => {
    routeChangeListeners.delete(listener);
  };
}

export function closeSidebar(): void {
  document.body.classList.remove("nav-open");
  byId("menuBtn")?.setAttribute("aria-expanded", "false");
}

export function toggleSidebar(): void {
  const isOpen = document.body.classList.toggle("nav-open");
  byId("menuBtn")?.setAttribute("aria-expanded", isOpen ? "true" : "false");
}

export function resolveAuthorizedScreen(requested: ScreenId): ScreenId {
  if (
    APP_SCREENS.has(requested) &&
    integrationService.isFeatureApiReady("auth") &&
    !sessionService.getState().isAuthenticated
  ) {
    return "login";
  }
  return requested;
}

export function show(view: string): void {
  apiClient.cancelAll();
  const requested: ScreenId = isValidScreen(view) ? view : "landing";
  const target: ScreenId = resolveAuthorizedScreen(requested);

  qsa<HTMLElement>("[data-screen]").forEach((el) => {
    el.hidden = el.dataset.screen !== target;
  });

  const shell = byId("shell");
  if (shell) shell.hidden = !APP_SCREENS.has(target);

  const current = NAV_PARENT_MAP[target] ?? target;
  qsa<HTMLElement>(".nav-link").forEach((el) => {
    el.classList.toggle("is-active", el.dataset.go === current);
  });

  const crumb = byId("crumb");
  if (crumb && target in SCREEN_TITLES) {
    crumb.textContent = t(SCREEN_TITLES[target]);
  }

  if (window.location.hash !== `#${target}`) {
    window.history.replaceState(null, "", `#${target}`);
  }

  closeSidebar();
  window.scrollTo(0, 0);
  routeChangeListeners.forEach((listener) => listener(target));
}

export function initRouter(): void {
  if (routerInitialized) return;
  routerInitialized = true;

  window.addEventListener("hashchange", () => {
    show(window.location.hash.slice(1));
  });

  byId("menuBtn")?.addEventListener("click", (event) => {
    event.stopPropagation();
    toggleSidebar();
  });

  byId("sideCloseBtn")?.addEventListener("click", (event) => {
    event.stopPropagation();
    closeSidebar();
  });

  qs(".scrim")?.addEventListener("click", closeSidebar);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && document.body.classList.contains("nav-open")) {
      closeSidebar();
    }
  });
}
