import { beforeEach, describe, expect, it, vi } from "vitest";
import { getLang, setLang, t } from "../../src/core/i18n.ts";
import * as router from "../../src/core/router.ts";
import {
  initAuthFeature,
  performLogout,
  resetAuthState,
  setAuthAdapter,
  verifyInitialSession,
} from "../../src/features/auth.feature.ts";
import { getTheme, initThemeFeature, setTheme, toggleTheme } from "../../src/features/theme.feature.ts";
import { ApiClient, ApiClientError } from "../../src/services/api-client.ts";
import type { AuthAdapter } from "../../src/services/contracts.ts";
import { integrationService } from "../../src/services/integration.service.ts";
import { sessionService } from "../../src/services/session.service.ts";

function buildSessionAndPrefsDom(): void {
  document.body.innerHTML = `
    <div id="auth-toast" hidden><span id="auth-toast-msg"></span></div>
    <div id="shell" hidden>
      <strong id="crumb"></strong>
      <button id="langBtn" type="button"><span id="langLabel">EN</span></button>
      <select id="lang"><option value="en">EN</option><option value="ar">AR</option></select>
      <input id="theme" type="checkbox" checked />
      <button data-theme-toggle type="button"><svg><use href="#i-moon"/></svg></button>
      <button id="logout-btn" type="button">Logout</button>
    </div>
    <div data-screen="landing"></div>
    <div data-screen="login" hidden>
      <form id="login-form" novalidate>
        <input id="login-email" type="email" />
        <div id="login-email-err" hidden></div>
        <input id="login-pass" type="password" />
        <div id="login-pass-err" hidden></div>
        <input id="login-remember" type="checkbox" />
        <button id="login-submit-btn" type="submit"><span class="btn-spinner" hidden></span><span class="btn-text">Sign In</span></button>
      </form>
    </div>
    <div data-screen="signup" hidden>
      <form id="signup-form" novalidate>
        <input id="su-name" type="text" />
        <div id="su-name-err" hidden></div>
        <input id="su-email" type="email" />
        <div id="su-email-err" hidden></div>
        <input id="su-pass" type="password" />
        <div id="su-pass-err" hidden></div>
        <input id="su-confirm-pass" type="password" />
        <div id="su-confirm-err" hidden></div>
        <input id="su-terms" type="checkbox" checked />
        <div id="su-terms-err" hidden></div>
        <button id="su-submit-btn" type="submit"><span class="btn-spinner" hidden></span><span class="btn-text">Sign Up</span></button>
      </form>
    </div>
    <section data-screen="dashboard" hidden></section>
  `;
}

describe("Session Expiration, Auth Guard, Language & Theme Switching", () => {
  let resetStoresSpy: ReturnType<typeof vi.fn<() => void>>;

  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    setLang("en");
    sessionService.clearSession();
    setAuthAdapter(null);
    resetAuthState();
    resetStoresSpy = vi.fn<() => void>();
    buildSessionAndPrefsDom();
    initThemeFeature();
    initAuthFeature(resetStoresSpy);
  });

  it("clears authenticated session, resets stores, cancels requests, and routes to login on 401 session expiration", async () => {
    const showSpy = vi.spyOn(router, "show").mockImplementation(() => {});
    const client = new ApiClient({ baseUrl: "https://api.test" });
    const cancelSpy = vi.spyOn(client, "cancelAll");

    const unbind = sessionService.bindApiUnauthorizedHandler(client);
    sessionService.setAuthenticatedSession({
      id: "u1",
      name: "Sanad",
      email: "sanad@example.com",
    });
    expect(sessionService.getState().isAuthenticated).toBe(true);

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: "Expired" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        })
      )
    );

    await expect(client.get("/protected")).rejects.toBeInstanceOf(ApiClientError);

    expect(cancelSpy).toHaveBeenCalledTimes(1);
    expect(sessionService.getState().mode).toBe("unauthenticated");
    expect(sessionService.getState().isAuthenticated).toBe(false);
    expect(resetStoresSpy).toHaveBeenCalledTimes(1);
    expect(showSpy).toHaveBeenCalledWith("login");

    unbind();
  });

  it("blocks protected app routes and redirects to login without redirect loops when backend auth is enabled", () => {
    vi.spyOn(integrationService, "isFeatureApiReady").mockReturnValue(true);

    expect(router.resolveAuthorizedScreen("dashboard")).toBe("login");
    expect(router.resolveAuthorizedScreen("settings")).toBe("login");
    expect(router.resolveAuthorizedScreen("login")).toBe("login");
    expect(router.resolveAuthorizedScreen("signup")).toBe("signup");

    router.show("dashboard");
    expect(document.querySelector<HTMLElement>("[data-screen='login']")!.hidden).toBe(false);
    expect(document.querySelector<HTMLElement>("[data-screen='dashboard']")!.hidden).toBe(true);
    expect(document.getElementById("shell")!.hidden).toBe(true);

    sessionService.setAuthenticatedSession({ id: "u1", name: "Nour", email: "nour@example.com" });
    expect(router.resolveAuthorizedScreen("dashboard")).toBe("dashboard");
    router.show("dashboard");
    expect(document.querySelector<HTMLElement>("[data-screen='dashboard']")!.hidden).toBe(false);
  });

  it("authenticates only after server response, clears password input, supports verification-required signup, and cleans up on logout", async () => {
    vi.spyOn(integrationService, "isFeatureApiReady").mockReturnValue(true);
    const showSpy = vi.spyOn(router, "show").mockImplementation(() => {});

    let resolveLogin!: (val: { id: string; name: string; email: string }) => void;
    const loginMock = vi.fn().mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveLogin = resolve;
        })
    );
    const logoutMock = vi.fn().mockResolvedValue(undefined);
    const signupMock = vi.fn().mockResolvedValueOnce({ user: null, requiresVerification: true });

    const adapter: AuthAdapter = {
      login: loginMock,
      signup: signupMock,
      getCurrentSession: vi.fn().mockResolvedValue({ id: "u2", name: "Lina", email: "lina@example.com" }),
      logout: logoutMock,
    };
    setAuthAdapter(adapter);

    const emailInput = document.getElementById("login-email") as HTMLInputElement;
    const passInput = document.getElementById("login-pass") as HTMLInputElement;
    emailInput.value = "lina@example.com";
    passInput.value = "SuperSecret123!";

    const form = document.getElementById("login-form") as HTMLFormElement;
    form.dispatchEvent(new Event("submit", { cancelable: true }));
    form.dispatchEvent(new Event("submit", { cancelable: true }));

    // Prevent duplicate submit while first request is in flight
    expect(loginMock).toHaveBeenCalledTimes(1);
    expect(sessionService.getState().isAuthenticated).toBe(false);

    resolveLogin({ id: "u2", name: "Lina", email: "lina@example.com" });
    await vi.waitFor(() => {
      expect(sessionService.getState().isAuthenticated).toBe(true);
    });
    expect(passInput.value).toBe("");
    expect(showSpy).toHaveBeenCalledWith("dashboard");

    await performLogout(resetStoresSpy);
    expect(logoutMock).toHaveBeenCalledTimes(1);
    expect(sessionService.getState().isAuthenticated).toBe(false);
    expect(resetStoresSpy).toHaveBeenCalled();
    expect(showSpy).toHaveBeenCalledWith("login");

    // Signup requiring email verification routes to login without authenticating
    (document.getElementById("su-name") as HTMLInputElement).value = "Omar";
    (document.getElementById("su-email") as HTMLInputElement).value = "omar@example.com";
    (document.getElementById("su-pass") as HTMLInputElement).value = "StrongPass123";
    (document.getElementById("su-confirm-pass") as HTMLInputElement).value = "StrongPass123";
    document.getElementById("signup-form")!.dispatchEvent(new Event("submit", { cancelable: true }));

    await vi.waitFor(() => {
      expect(signupMock).toHaveBeenCalledTimes(1);
    });
    expect(sessionService.getState().isAuthenticated).toBe(false);
    expect(document.getElementById("auth-toast-msg")!.textContent).toBe(t("auth.verifyRequired"));

    // Initial session verification restores valid authenticated session
    expect(await verifyInitialSession()).toBe(true);
    expect(sessionService.getState().user?.email).toBe("lina@example.com");
  });

  it("switches language between English LTR and Arabic RTL cleanly", () => {
    setLang("ar");
    expect(getLang()).toBe("ar");
    expect(document.documentElement.lang).toBe("ar");
    expect(document.documentElement.dir).toBe("rtl");

    setLang("en");
    expect(getLang()).toBe("en");
    expect(document.documentElement.lang).toBe("en");
    expect(document.documentElement.dir).toBe("ltr");
  });

  it("switches and persists light and dark theme modes", () => {
    setTheme("dark");
    expect(getTheme()).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("aisawa-theme")).toBe("dark");

    toggleTheme();
    expect(getTheme()).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(localStorage.getItem("aisawa-theme")).toBe("light");
  });
});
