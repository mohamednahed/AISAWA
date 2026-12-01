import { beforeEach, describe, expect, it, vi } from "vitest";
import { setLang } from "../../src/core/i18n.ts";
import * as router from "../../src/core/router.ts";
import {
  createNewConversation,
  getActiveChatMessages,
  getChatThreads,
  initChatFeature,
  resetChatState,
  retryFailedMessage,
  setChatAdapter,
  submitChatPrompt,
} from "../../src/features/chat.feature.ts";
import {
  addAttachmentFiles,
  getSelectedFilesSnapshot,
  getUploadStatusSnapshot,
  initScanFeature,
  resetScanState,
  setAttachmentsAdapter,
  submitScanOrUpload,
} from "../../src/features/scan.feature.ts";
import type { AttachmentsAdapter, ChatAdapter } from "../../src/services/contracts.ts";
import { integrationService } from "../../src/services/integration.service.ts";

function buildChatDom(): void {
  document.body.innerHTML = `
    <button id="chat-new-btn" type="button">New thread</button>
    <button id="chat-clear-btn" type="button">Clear</button>
    <div id="chat-threads-list"></div>
    <span id="chat-context-pill" hidden></span>
    <div id="chat-empty-state" hidden></div>
    <div id="thread"></div>
    <div id="chat-error-box" hidden></div>
    <form id="chat-form">
      <input id="chat-input" type="text" />
      <button id="chat-send-btn" type="submit">Send</button>
    </form>
  `;
}

function buildScanDom(): void {
  document.body.innerHTML = `
    <div id="auth-toast" hidden><span id="auth-toast-msg"></span></div>
    <div id="scan-error-box" hidden></div>
    <div id="scan-status-box" hidden></div>
    <div id="drop"><span id="file-label"></span><input id="file" type="file" /></div>
    <div id="scan-files-wrap" hidden>
      <button id="scan-files-clear" type="button">Clear</button>
      <div id="scan-confirm-box" hidden>
        <span id="scan-confirm-msg"></span>
        <button id="scan-confirm-yes" type="button">Confirm</button>
        <button id="scan-confirm-no" type="button">Cancel</button>
      </div>
      <ul id="scan-file-list"></ul>
    </div>
    <div id="scan-upload-wrap" hidden>
      <strong id="scan-upload-pct">0%</strong>
      <div class="bar"><span id="scan-upload-bar"></span></div>
      <button id="scan-upload-cancel" type="button" hidden>Cancel</button>
      <button id="scan-upload-retry" type="button" hidden>Retry</button>
    </div>
    <input id="target-url" type="url" />
    <textarea id="snippet"></textarea>
    <input id="own" type="checkbox" checked />
    <button id="scan-start-btn" type="button">Start</button>
  `;
}

describe("AI Assistant Chat Feature", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    setLang("en");
    setChatAdapter(null);
    resetChatState();
    buildChatDom();
    initChatFeature();
  });

  it("creates a new conversation with context and switches to it", async () => {
    const initialCount = getChatThreads().length;
    const created = await createNewConversation({ title: "Audit #9", reportId: "rep-9", findingId: "xss" });

    expect(getChatThreads().length).toBe(initialCount + 1);
    expect(document.getElementById("chat-context-pill")!.hidden).toBe(false);
    expect(document.getElementById("chat-context-pill")!.textContent).toContain("XSS");
    expect(created.id).toBeTruthy();
  });

  it("prevents duplicate submissions while in flight and supports retry after failure", async () => {
    vi.spyOn(integrationService, "isFeatureApiReady").mockReturnValue(true);

    let rejectFirst!: (err: Error) => void;
    const sendMock = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise((_, reject) => {
            rejectFirst = reject;
          })
      )
      .mockResolvedValueOnce({
        id: "srv-1",
        role: "ai",
        customText: "Use parameterized SQL:\n```python\ncursor.execute(sql, (u,))\n```",
        time: "11:00",
        status: "sent",
      });

    const adapter: ChatAdapter = {
      listThreads: vi.fn().mockResolvedValue([]),
      createThread: vi.fn(),
      getMessages: vi.fn().mockResolvedValue([]),
      sendMessage: sendMock,
    };
    setChatAdapter(adapter);

    const p1 = submitChatPrompt("Explain parameterized queries");
    const p2 = submitChatPrompt("Explain parameterized queries");

    expect(await p2).toBe(false);
    expect(sendMock).toHaveBeenCalledTimes(1);

    rejectFirst(new Error("Network offline"));
    await p1;

    const afterFail = getActiveChatMessages();
    const failedMsg = afterFail[afterFail.length - 1];
    expect(failedMsg.status).toBe("failed");
    expect(document.getElementById("chat-error-box")!.hidden).toBe(false);

    await retryFailedMessage(failedMsg.id);
    expect(sendMock).toHaveBeenCalledTimes(2);
    expect(sendMock.mock.calls[1][0].clientMessageId).toBe(failedMsg.clientMessageId);

    const codeBlocks = document.querySelectorAll("#thread pre.bubble-code");
    expect(codeBlocks.length).toBe(1);
    expect(codeBlocks[0].textContent).toContain("cursor.execute");
  });
});

describe("File Attachments & Upload Feature", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    setLang("en");
    setAttachmentsAdapter(null);
    resetScanState();
    buildScanDom();
    initScanFeature();
  });

  it("validates extensions, zero-byte files, max file size, and deletion confirmation", () => {
    const exe = new File(["abc"], "malware.exe", { type: "application/octet-stream" });
    const empty = new File([], "empty.py", { type: "text/x-python" });
    const oversized = new File([new Uint8Array(2 * 1024 * 1024 + 10)], "big.ts", { type: "text/plain" });
    const valid = new File(["print('ok')"], "app.py", { type: "text/x-python" });

    expect(addAttachmentFiles([exe]).acceptedCount).toBe(0);
    expect(document.getElementById("scan-error-box")!.hidden).toBe(false);

    expect(addAttachmentFiles([empty]).acceptedCount).toBe(0);
    expect(addAttachmentFiles([oversized]).acceptedCount).toBe(0);
    expect(addAttachmentFiles([valid]).acceptedCount).toBe(1);
    expect(getSelectedFilesSnapshot().length).toBe(1);

    // Clicking clear requires explicit confirmation first
    document.getElementById("scan-files-clear")!.click();
    expect(document.getElementById("scan-confirm-box")!.hidden).toBe(false);
    expect(getSelectedFilesSnapshot().length).toBe(1);

    document.getElementById("scan-confirm-yes")!.click();
    expect(getSelectedFilesSnapshot().length).toBe(0);
  });

  it("tracks upload progress, handles upload failure, and succeeds only after server confirmation", async () => {
    vi.spyOn(router, "show").mockImplementation(() => {});
    vi.spyOn(integrationService, "isFeatureApiReady").mockReturnValue(true);

    const valid = new File(["const x = 1;"], "index.ts", { type: "text/plain" });
    addAttachmentFiles([valid]);

    const uploadMock = vi
      .fn()
      .mockImplementationOnce(async ({ onUploadProgress }) => {
        onUploadProgress?.(50, 100);
        throw new Error("Upload failed");
      })
      .mockImplementationOnce(async ({ onUploadProgress }) => {
        onUploadProgress?.(100, 100);
        return {
          scanId: "scan-123",
          attachments: [
            { id: "att-1", name: "index.ts", size: 12, mimeType: "text/plain", ownerType: "audit" },
          ],
        };
      });

    const adapter: AttachmentsAdapter = {
      uploadFiles: uploadMock,
    };
    setAttachmentsAdapter(adapter);

    const firstOk = await submitScanOrUpload({ ownershipConfirmed: true, ownerType: "audit" });
    expect(firstOk).toBe(false);
    expect(getUploadStatusSnapshot().status).toBe("failed");
    expect(getUploadStatusSnapshot().progressPct).toBe(50);
    expect(document.getElementById("scan-upload-retry")!.hidden).toBe(false);

    const secondOk = await submitScanOrUpload({ ownershipConfirmed: true, ownerType: "audit" });
    expect(secondOk).toBe(true);
    expect(getUploadStatusSnapshot().status).toBe("uploaded");
    expect(getUploadStatusSnapshot().progressPct).toBe(100);
  });
});
