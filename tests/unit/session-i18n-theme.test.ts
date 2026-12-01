import { beforeEach, describe, expect, it, vi } from "vitest";
import { getLang, setLang } from "../../src/core/i18n.ts";
import * as router from "../../src/core/router.ts";
import { initAuthFeature } from "../../src/features/auth.feature.ts";
import { getTheme, initThemeFeature, setTheme, toggleTheme } from "../../src/features/theme.feature.ts";
import { ApiClient, ApiClientError } from "../../src/services/api-client.ts";
import { sessionService } from "../../src/services/session.service.ts";

function buildSessionAndPrefsDom(): void {
  document.body.innerHTML = `
    <div id="auth-toast" hidden><span id="auth-toast-msg"></span></div>
    <button id="langBtn" type="button"><span id="langLabel">EN</span></button>
    <select id="lang"><option value="en">EN</option><option value="ar">AR</option></select>
    <input id="theme" type="checkbox" checked />
    <button data-theme-toggle type="button"><svg><use href="#i-moon"/></svg></button>
    <strong id="crumb"></strong>
    <input id="login-email" type="email" />
    <input id="login-pass" type="password" />
    <button id="logout-btn" type="button">Logout</button>
  `;
}

describe("Session Expiration, Language & Theme Switching", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    sessionService.clearSession();
    buildSessionAndPrefsDom();
    initThemeFeature();
    initAuthFeature();
  });

  it("clears authenticated session, cancels requests, and routes to login on 401 session expiration", async () => {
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
    expect(showSpy).toHaveBeenCalledWith("login");

    unbind();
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
