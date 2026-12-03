import { beforeEach, describe, expect, it, vi } from "vitest";
import { setLang, t } from "../../src/core/i18n.ts";
import { loadDashboard, resetDashboardState, setDashboardAdapter } from "../../src/features/dashboard.feature.ts";
import { loadNotifications, resetNotificationsDemoState, setNotificationsAdapter } from "../../src/features/notifications.feature.ts";
import { loadReport, resetReportState, setReportsAdapter } from "../../src/features/report.feature.ts";
import { ApiClient, ApiClientError, mapApiErrorToI18nKey } from "../../src/services/api-client.ts";
import type { DashboardAdapter, NotificationsAdapter, ReportsAdapter } from "../../src/services/contracts.ts";
import { integrationService } from "../../src/services/integration.service.ts";

/**
 * MOCKED FRONTEND INTEGRATION TESTS
 * NOTE: These tests run against controlled fetch / XMLHttpRequest doubles ONLY.
 * No live backend server from Sanad exists in this environment yet.
 */
describe("ApiClient Error Normalization & Multipart Upload Transport (Mocked)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    setLang("en");
  });

  it("maps HTTP, timeout, abort, parse, invalid structure, network, and unconfigured errors safely in EN and AR", async () => {
    const cases: Array<[ApiClientError, string]> = [
      [new ApiClientError("Bad Request", 400, null, "HTTP_ERROR"), "err.badRequest"],
      [new ApiClientError("Unauthorized", 401, null, "HTTP_ERROR"), "err.sessionExpired"],
      [new ApiClientError("Forbidden", 403, null, "HTTP_ERROR"), "err.forbidden"],
      [new ApiClientError("Not Found", 404, null, "HTTP_ERROR"), "err.notFound"],
      [new ApiClientError("Conflict", 409, null, "HTTP_ERROR"), "err.conflict"],
      [new ApiClientError("Too Large", 413, null, "HTTP_ERROR"), "err.payloadTooLarge"],
      [new ApiClientError("Validation", 422, null, "HTTP_ERROR"), "err.validation"],
      [new ApiClientError("Rate Limited", 429, null, "HTTP_ERROR"), "err.rateLimited"],
      [new ApiClientError("Server Error", 500, null, "HTTP_ERROR"), "err.server"],
      [new ApiClientError("Gateway", 503, null, "HTTP_ERROR"), "err.server"],
      [new ApiClientError("Timeout", 0, null, "TIMEOUT"), "err.timeout"],
      [new ApiClientError("Aborted", 0, null, "ABORTED"), "err.aborted"],
      [new ApiClientError("Bad JSON", 200, null, "PARSE_ERROR"), "err.invalidJson"],
      [new ApiClientError("Unexpected Shape", 0, null, "INVALID_RESPONSE"), "err.unexpectedResponse"],
      [new ApiClientError("Network", 0, null, "NETWORK_ERROR"), "err.network"],
      [new ApiClientError("Unconfigured", 0, null, "UNCONFIGURED"), "err.pendingContract"],
    ];

    for (const [err, expectedKey] of cases) {
      expect(mapApiErrorToI18nKey(err)).toBe(expectedKey);
      setLang("en");
      expect(t(expectedKey)).not.toBe(expectedKey);
      setLang("ar");
      expect(t(expectedKey)).not.toBe(expectedKey);
    }

    // Raw stack traces / unknown Errors collapse to neutral err.unexpected key
    expect(mapApiErrorToI18nKey(new Error("TypeError: stack at line 99"))).toBe("err.unexpected");

    // Unconfigured client rejects immediately with UNCONFIGURED
    const unconfigured = new ApiClient({ baseUrl: "" });
    await expect(unconfigured.get("/any")).rejects.toMatchObject({ code: "UNCONFIGURED" });

    // Fetch 200 with invalid JSON throws PARSE_ERROR
    const client = new ApiClient({ baseUrl: "https://api.example.test" });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response("{invalid-json", {
          status: 200,
          headers: { "content-type": "application/json" },
        })
      )
    );
    await expect(client.get("/broken-json")).rejects.toMatchObject({ code: "PARSE_ERROR" });

    // Fetch network failure throws NETWORK_ERROR
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(client.get("/offline")).rejects.toMatchObject({ code: "NETWORK_ERROR" });
  });

  it("streams FormData uploads via XHR without forcing JSON Content-Type, reports progress, handles 2xx invalid JSON, and honors abort", async () => {
    const client = new ApiClient({ baseUrl: "https://api.example.test" });

    class MockXhr {
      static instances: MockXhr[] = [];
      method = "";
      url = "";
      withCredentials = false;
      timeout = 0;
      status = 200;
      responseText = JSON.stringify({ scanId: "s-1", attachments: [] });
      headers: Record<string, string> = {};
      responseHeaders = "content-type: application/json\r\n";
      uploadListeners: Record<string, (ev: ProgressEvent) => void> = {};
      upload = {
        addEventListener: (name: string, cb: (ev: ProgressEvent) => void) => {
          this.uploadListeners[name] = cb;
        },
      };
      listeners: Record<string, () => void> = {};
      aborted = false;

      constructor() {
        MockXhr.instances.push(this);
      }

      open(method: string, url: string): void {
        this.method = method;
        this.url = url;
      }
      setRequestHeader(name: string, val: string): void {
        this.headers[name.toLowerCase()] = val;
      }
      addEventListener(name: string, cb: () => void): void {
        this.listeners[name] = cb;
      }
      getAllResponseHeaders(): string {
        return this.responseHeaders;
      }
      send(_body: unknown): void {
        if (this.uploadListeners.progress) {
          this.uploadListeners.progress({
            lengthComputable: true,
            loaded: 64,
            total: 128,
          } as ProgressEvent);
        }
        queueMicrotask(() => {
          if (!this.aborted) {
            this.listeners.load?.();
          }
        });
      }
      abort(): void {
        this.aborted = true;
        this.listeners.abort?.();
      }
    }

    vi.stubGlobal("XMLHttpRequest", MockXhr);

    const form = new FormData();
    form.append("file", new File(["print(1)"], "app.py", { type: "text/x-python" }));

    const progressSpy = vi.fn();
    const res = await client.post("/uploads", form, { onUploadProgress: progressSpy });

    expect(res.ok).toBe(true);
    expect(progressSpy).toHaveBeenCalledWith(64, 128);
    expect(MockXhr.instances[0].headers["content-type"]).toBeUndefined();

    // 2xx invalid JSON from XHR rejects with PARSE_ERROR cleanly
    class InvalidJsonXhr extends MockXhr {
      override responseText = "{not-json";
    }
    vi.stubGlobal("XMLHttpRequest", InvalidJsonXhr);
    await expect(
      client.post("/uploads", form, { onUploadProgress: vi.fn() })
    ).rejects.toMatchObject({ code: "PARSE_ERROR" });

    // AbortSignal rejects with ABORTED
    class SlowXhr extends MockXhr {
      override send(): void {
        // stays pending until aborted
      }
    }
    vi.stubGlobal("XMLHttpRequest", SlowXhr);
    const controller = new AbortController();
    const pending = client.post("/uploads", form, {
      onUploadProgress: vi.fn(),
      signal: controller.signal,
    });
    controller.abort();
    await expect(pending).rejects.toMatchObject({ code: "ABORTED", isAborted: true });
  });
});

describe("Feature Adapter Payload Validation Against Malformed Backend Responses (Mocked)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    setLang("en");
  });

  it("rejects malformed Dashboard, Notifications, and Report payloads cleanly via error states without demo fallback", async () => {
    vi.spyOn(integrationService, "isFeatureApiReady").mockReturnValue(true);

    document.body.innerHTML = `
      <div id="dash-state-box" hidden><div id="dash-state-spinner" hidden></div><h2 id="dash-state-title"></h2><p id="dash-state-desc"></p><button id="dash-state-action" hidden></button></div>
      <div id="dash-content"></div>
      <div id="note-loading-state" hidden></div>
      <div id="note-error-state" hidden><p id="note-error-msg"></p></div>
      <div id="note-empty-state" hidden></div>
      <div id="note-boxes-stack"></div>
      <div id="report-error-box" hidden></div>
    `;

    resetDashboardState();
    setDashboardAdapter({
      getDashboardSummary: vi.fn().mockResolvedValue(null),
    } as unknown as DashboardAdapter);
    await loadDashboard();
    expect(document.getElementById("dash-state-box")!.hidden).toBe(false);
    expect(document.getElementById("dash-state-box")!.classList.contains("is-error")).toBe(true);

    resetNotificationsDemoState();
    setNotificationsAdapter({
      listNotifications: vi.fn().mockResolvedValue({ items: "not-an-array" }),
      markAsRead: vi.fn(),
      markAllAsRead: vi.fn(),
    } as unknown as NotificationsAdapter);
    await loadNotifications();
    expect(document.getElementById("note-error-state")!.hidden).toBe(false);

    resetReportState();
    setReportsAdapter({
      getReport: vi.fn().mockResolvedValue({ id: "r1", findings: [{}] }),
    } as unknown as ReportsAdapter);
    await loadReport("r1");
    expect(document.getElementById("report-error-box")!.hidden).toBe(false);
  });
});
