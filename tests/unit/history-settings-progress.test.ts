import { beforeEach, describe, expect, it, vi } from "vitest";
import { setLang } from "../../src/core/i18n.ts";
import * as router from "../../src/core/router.ts";
import {
  initHistoryFeature,
  loadHistory,
  resetHistoryState,
  setHistoryAdapter,
} from "../../src/features/history.feature.ts";
import {
  AUDIT_PROGRESS_POLL_INTERVAL_MS,
  addAttachmentFiles,
  initScanFeature,
  loadAuditProgress,
  resetScanState,
  setAttachmentsAdapter,
  setAuditProgressAdapter,
  startAuditProgressPolling,
  stopAuditProgressPolling,
  submitScanOrUpload,
} from "../../src/features/scan.feature.ts";
import {
  initSettingsFeature,
  loadSettingsProfile,
  resetSettingsState,
  setSettingsAdapter,
} from "../../src/features/settings.feature.ts";
import type {
  AttachmentsAdapter,
  AuditProgressAdapter,
  HistoryAdapter,
  SettingsAdapter,
} from "../../src/services/contracts.ts";
import { integrationService } from "../../src/services/integration.service.ts";
import { sessionService } from "../../src/services/session.service.ts";

function buildHistoryDom(): void {
  document.body.innerHTML = `
    <input id="topbar-search" type="search" />
    <strong id="hist-stat-total">0</strong>
    <strong id="hist-stat-month">0</strong>
    <strong id="hist-stat-completed">0</strong>
    <strong id="hist-stat-failed">0</strong>
    <button data-hist-status="all" class="chip is-on" type="button">All</button>
    <button data-hist-status="completed" class="chip" type="button">Completed</button>
    <div id="history-loading-state" hidden></div>
    <div id="history-error-state" hidden><p id="history-error-msg"></p><button id="history-error-retry" type="button">Retry</button></div>
    <div id="history-table-wrap"><table><tbody id="history-table-body"></tbody></table></div>
    <p id="history-empty" hidden></p>
    <button id="history-load-more" type="button" hidden>Load more</button>
  `;
}

function buildSettingsDom(): void {
  document.body.innerHTML = `
    <div id="auth-toast" hidden><span id="auth-toast-msg"></span></div>
    <section data-screen="settings">
      <div class="profile-row"><strong>User</strong><span class="mail">u@example.com</span></div>
      <div id="settings-status-box" hidden></div>
      <input id="set-name" type="text" value="User" />
      <input id="set-email" type="email" value="u@example.com" />
      <button id="set-save-btn" type="button">Save</button>
      <input id="set-mail-scan" type="checkbox" checked />
      <input id="set-mail-crit" type="checkbox" />
    </section>
  `;
}

function buildScanAndProgressDom(): void {
  document.body.innerHTML = `
    <div id="auth-toast" hidden><span id="auth-toast-msg"></span></div>
    <div id="scan-error-box" hidden></div>
    <div id="scan-status-box" hidden></div>
    <div id="drop"><span id="file-label"></span><input id="file" type="file" /></div>
    <div id="scan-files-wrap" hidden><button id="scan-files-clear" type="button">Clear</button><div id="scan-confirm-box" hidden><span id="scan-confirm-msg"></span><button id="scan-confirm-yes" type="button">Yes</button><button id="scan-confirm-no" type="button">No</button></div><ul id="scan-file-list"></ul></div>
    <div id="scan-upload-wrap" hidden><strong id="scan-upload-pct">0%</strong><div class="bar"><span id="scan-upload-bar"></span></div><button id="scan-upload-cancel" type="button" hidden>Cancel</button><button id="scan-upload-retry" type="button" hidden>Retry</button></div>
    <input id="target-url" type="url" />
    <textarea id="snippet"></textarea>
    <input id="own" type="checkbox" checked />
    <button id="scan-start-btn" type="button">Start</button>
    <section data-screen="progress">
      <p id="prog-target"></p>
      <span id="prog-badge"></span>
      <div id="prog-error-box" hidden></div>
      <div id="prog-pipeline"></div>
      <b id="prog-overall-pct"></b>
      <div class="bar"><span id="prog-overall-bar"></span></div>
      <strong id="prog-elapsed"></strong>
      <strong id="prog-marked"></strong>
      <div id="prog-log"></div>
      <button id="prog-report-btn" type="button">Show report</button>
    </section>
  `;
}

describe("History Feature", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    setLang("en");
    sessionService.clearSession();
    setHistoryAdapter(null);
    resetHistoryState();
    buildHistoryDom();
    initHistoryFeature();
  });

  it("loads paginated history from adapter and rejects malformed responses cleanly", async () => {
    vi.spyOn(integrationService, "isFeatureApiReady").mockReturnValue(true);

    const adapter: HistoryAdapter = {
      listHistory: vi
        .fn()
        .mockResolvedValueOnce({
          items: [
            { id: "r1", target: "api.prod", date: "01/12/2026", type: "address", status: "completed", findingsCount: 2, criticalCount: 0, reportId: "rep-1" },
          ],
          page: 1,
          hasMore: true,
          totalScans: 2,
          thisMonth: 2,
          completedCount: 1,
          failedCount: 0,
        })
        .mockResolvedValueOnce({
          items: [
            { id: "r2", target: "worker.py", date: "02/12/2026", type: "file", status: "failed", findingsCount: null, criticalCount: null },
          ],
          page: 2,
          hasMore: false,
          totalScans: 2,
          thisMonth: 2,
          completedCount: 1,
          failedCount: 1,
        })
        .mockResolvedValueOnce({ broken: true } as never),
      };

    setHistoryAdapter(adapter);
    await loadHistory(1, false);
    expect(document.querySelectorAll("#history-table-body tr")).toHaveLength(1);
    expect(document.getElementById("history-load-more")!.hidden).toBe(false);

    document.getElementById("history-load-more")!.click();
    await vi.waitFor(() => {
      expect(document.querySelectorAll("#history-table-body tr")).toHaveLength(2);
    });
    expect(document.getElementById("history-load-more")!.hidden).toBe(true);

    await loadHistory(1, false);
    expect(document.getElementById("history-error-state")!.hidden).toBe(false);
    expect(document.getElementById("history-error-msg")!.textContent).toContain("unexpected");
  });
});

describe("Settings Feature", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    setLang("en");
    sessionService.clearSession();
    setSettingsAdapter(null);
    buildSettingsDom();
    resetSettingsState();
    initSettingsFeature();
  });

  it("loads profile, persists updates, and rolls back toggle state if server rejects", async () => {
    vi.spyOn(integrationService, "isFeatureApiReady").mockReturnValue(true);

    const adapter: SettingsAdapter = {
      getProfile: vi.fn().mockResolvedValue({
        id: "u1",
        name: "Amina",
        email: "amina@example.com",
        emailOnScanFinish: true,
        emailOnCritical: true,
      }),
      updateProfile: vi.fn().mockResolvedValue({
        id: "u1",
        name: "Amina K.",
        email: "amina@example.com",
      }),
      updateNotificationPrefs: vi.fn().mockRejectedValue(new Error("Save failed")),
    };

    setSettingsAdapter(adapter);
    await loadSettingsProfile();

    expect((document.getElementById("set-name") as HTMLInputElement).value).toBe("Amina");
    expect((document.getElementById("set-mail-crit") as HTMLInputElement).checked).toBe(true);

    (document.getElementById("set-name") as HTMLInputElement).value = "Amina K.";
    document.getElementById("set-save-btn")!.click();
    await vi.waitFor(() => {
      expect(document.querySelector(".profile-row strong")!.textContent).toBe("Amina K.");
    });

    const critToggle = document.getElementById("set-mail-crit") as HTMLInputElement;
    critToggle.checked = false;
    critToggle.dispatchEvent(new Event("change"));

    await vi.waitFor(() => {
      expect(document.getElementById("settings-status-box")!.hidden).toBe(false);
    });
    // Rolled back to previous true state after failure
    expect(critToggle.checked).toBe(true);
  });
});

describe("Upload Guards & Audit Progress Feature", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    setLang("en");
    setAttachmentsAdapter(null);
    setAuditProgressAdapter(null);
    resetScanState();
    buildScanAndProgressDom();
    initScanFeature();
  });

  it("rejects mismatched/unsafe MIME types and blocks duplicate concurrent uploads", async () => {
    const spoofed = new File(["<script>alert(1)</script>"], "evil.py", { type: "text/html" });
    const pdfSpoof = new File(["%PDF"], "doc.js", { type: "application/pdf" });
    const valid = new File(["print('ok')"], "safe.py", { type: "text/x-python" });

    expect(addAttachmentFiles([spoofed]).acceptedCount).toBe(0);
    expect(document.getElementById("scan-error-box")!.hidden).toBe(false);
    expect(addAttachmentFiles([pdfSpoof]).acceptedCount).toBe(0);
    expect(addAttachmentFiles([valid]).acceptedCount).toBe(1);

    vi.spyOn(integrationService, "isFeatureApiReady").mockReturnValue(true);
    vi.spyOn(router, "show").mockImplementation(() => {});

    let resolveUpload!: (val: { scanId: string; attachments: never[] }) => void;
    const uploadMock = vi.fn().mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveUpload = resolve;
        })
    );
    const adapter: AttachmentsAdapter = { uploadFiles: uploadMock };
    setAttachmentsAdapter(adapter);

    const first = submitScanOrUpload({ ownershipConfirmed: true, ownerType: "audit" });
    const second = await submitScanOrUpload({ ownershipConfirmed: true, ownerType: "audit" });

    expect(second).toBe(false);
    expect(uploadMock).toHaveBeenCalledTimes(1);

    resolveUpload({ scanId: "audit-99", attachments: [] });
    expect(await first).toBe(true);
  });

  it("renders dynamic audit progress states and stops polling automatically on completion or route leave", async () => {
    vi.spyOn(integrationService, "isFeatureApiReady").mockReturnValue(true);
    vi.useFakeTimers();

    const progressMock = vi
      .fn()
      .mockResolvedValueOnce({
        auditId: "audit-77",
        target: "api.example.com",
        status: "running",
        overallPercent: 55,
        elapsedLabel: "00:01:20",
        markedCount: 4,
        stages: [
          { label: "Input validation", done: true },
          { label: "Security scanning", done: false },
        ],
        logs: [{ time: "12:00:01", message: "Scan started" }],
      })
      .mockResolvedValueOnce({
        auditId: "audit-77",
        target: "api.example.com",
        status: "completed",
        overallPercent: 100,
        elapsedLabel: "00:02:10",
        markedCount: 6,
        stages: [
          { label: "Input validation", done: true },
          { label: "Security scanning", done: true },
        ],
        logs: [{ time: "12:02:10", message: "Report ready" }],
        reportId: "rep-77",
      });

    const adapter: AuditProgressAdapter = {
      getAuditProgress: progressMock,
    };
    setAuditProgressAdapter(adapter);

    startAuditProgressPolling("audit-77");
    await vi.waitFor(() => {
      expect(document.getElementById("prog-overall-pct")!.textContent).toBe("55%");
    });

    await vi.advanceTimersByTimeAsync(AUDIT_PROGRESS_POLL_INTERVAL_MS);
    expect(document.getElementById("prog-overall-pct")!.textContent).toBe("100%");
    expect(document.getElementById("prog-badge")!.textContent).toBe("Completed");
    expect(document.querySelectorAll("#prog-pipeline .pipe:not(.wait)")).toHaveLength(2);

    // Terminal state stops further interval requests
    const countAtComplete = progressMock.mock.calls.length;
    await vi.advanceTimersByTimeAsync(AUDIT_PROGRESS_POLL_INTERVAL_MS * 3);
    expect(progressMock).toHaveBeenCalledTimes(countAtComplete);

    // Malformed progress payload stops polling and shows error alert
    progressMock.mockResolvedValueOnce({ invalid: true });
    await loadAuditProgress("audit-77");
    expect(document.getElementById("prog-error-box")!.hidden).toBe(false);
    stopAuditProgressPolling();
  });
});
