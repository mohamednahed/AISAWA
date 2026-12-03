import { APP_CONFIG } from "../core/config.ts";
import { byId, clearChildren, createEl, formatFileSize, showToast } from "../core/dom-helpers.ts";
import { getLang, t } from "../core/i18n.ts";
import { onRouteChange, show } from "../core/router.ts";
import {
  assertArray,
  assertRecord,
  createInvalidResponseError,
  toBooleanFlag,
  toNonNegativeInt,
  toSafeString,
} from "../core/transformers.ts";
import { mapApiErrorToI18nKey, type ApiClientError } from "../services/api-client.ts";
import type {
  AttachmentOwnerScope,
  AttachmentRecord,
  AttachmentsAdapter,
  AuditProgressAdapter,
  AuditProgressData,
  AuditRunStatus,
} from "../services/contracts.ts";
import { integrationService } from "../services/integration.service.ts";

const ALLOWED_EXTENSIONS = new Set(APP_CONFIG.uploadLimits.allowedExtensions);
const MAX_FILE_BYTES = APP_CONFIG.uploadLimits.maxFileBytes;
const MAX_FILES_COUNT = APP_CONFIG.uploadLimits.maxFilesPerScan;
export const AUDIT_PROGRESS_POLL_INTERVAL_MS = 4000;

const ALLOWED_EXPLICIT_MIMES = new Set([
  "application/javascript",
  "application/x-javascript",
  "application/ecmascript",
  "application/typescript",
  "application/x-typescript",
  "application/x-python",
  "application/x-python-code",
  "application/octet-stream",
]);

export type UploadStatus = "idle" | "uploading" | "uploaded" | "failed";

let selectedFiles: File[] = [];
let confirmedAttachments: AttachmentRecord[] = [];
let attachmentsAdapter: AttachmentsAdapter | null = null;
let auditProgressAdapter: AuditProgressAdapter | null = null;
let activeAuditId: string | null = null;
let progressPollTimer: ReturnType<typeof setInterval> | null = null;
let activeProgressController: AbortController | null = null;
let scanRouteListenerBound = false;
let uploadStatus: UploadStatus = "idle";
let uploadProgressPct = 0;
let activeUploadController: AbortController | null = null;
let pendingRemoval: { type: "single"; index: number } | { type: "all" } | null = null;
let lastSubmitInput: { targetUrl?: string; snippet?: string; ownershipConfirmed: boolean; ownerType: AttachmentOwnerScope } | null = null;

export function setAttachmentsAdapter(adapter: AttachmentsAdapter | null): void {
  attachmentsAdapter = adapter;
}

export function setAuditProgressAdapter(adapter: AuditProgressAdapter | null): void {
  auditProgressAdapter = adapter;
}

export function getActiveAuditId(): string | null {
  return activeAuditId;
}

export function stopAuditProgressPolling(): void {
  if (progressPollTimer !== null) {
    clearInterval(progressPollTimer);
    progressPollTimer = null;
  }
  activeProgressController?.abort();
  activeProgressController = null;
}

export function resetScanState(): void {
  stopAuditProgressPolling();
  activeUploadController?.abort();
  activeUploadController = null;
  activeAuditId = null;
  selectedFiles = [];
  confirmedAttachments = [];
  uploadStatus = "idle";
  uploadProgressPct = 0;
  pendingRemoval = null;
  lastSubmitInput = null;
}

export function getSelectedFilesSnapshot(): readonly File[] {
  return [...selectedFiles];
}

export function getUploadStatusSnapshot(): { status: UploadStatus; progressPct: number } {
  return { status: uploadStatus, progressPct: uploadProgressPct };
}

export function getFileExtension(filename: string): string {
  const idx = filename.lastIndexOf(".");
  return idx >= 0 ? filename.slice(idx).toLowerCase() : "";
}

function getFileTypeLabel(ext: string): string {
  switch (ext) {
    case ".py":
      return "Python";
    case ".js":
      return "JavaScript";
    case ".jsx":
      return "JSX";
    case ".ts":
      return "TypeScript";
    default:
      return "Code";
  }
}

export function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isAllowedFileMime(file: File): boolean {
  const rawMime = (file.type ?? "").split(";")[0].trim().toLowerCase();
  if (!rawMime) return true;
  if (rawMime === "text/html" || rawMime === "image/svg+xml") return false;
  if (rawMime.startsWith("text/")) return true;
  return ALLOWED_EXPLICIT_MIMES.has(rawMime);
}

export function validateIncomingFiles(
  incoming: File[],
  existing: readonly File[]
): { accepted: File[]; errors: string[] } {
  const accepted: File[] = [];
  const errors: string[] = [];

  for (const item of incoming) {
    const ext = getFileExtension(item.name);
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      errors.push(`${item.name}: ${t("scan.errType")}`);
      continue;
    }
    if (!isAllowedFileMime(item)) {
      errors.push(`${item.name}: ${t("scan.errMime")}`);
      continue;
    }
    if (item.size === 0) {
      errors.push(`${item.name}: ${t("scan.errEmptyFile")}`);
      continue;
    }
    if (item.size > MAX_FILE_BYTES) {
      errors.push(`${item.name}: ${t("scan.errSize")} (${formatFileSize(item.size)})`);
      continue;
    }
    if (existing.length + accepted.length >= MAX_FILES_COUNT) {
      errors.push(t("scan.errMaxFiles"));
      break;
    }

    const alreadyPresent = [...existing, ...accepted].some(
      (prev) =>
        prev.name === item.name &&
        prev.size === item.size &&
        prev.lastModified === item.lastModified
    );
    if (!alreadyPresent) {
      accepted.push(item);
    }
  }

  return { accepted, errors };
}

function setScanError(message = ""): void {
  const errBox = byId("scan-error-box");
  if (!errBox) return;
  if (!message) {
    errBox.hidden = true;
    errBox.textContent = "";
    return;
  }
  errBox.textContent = message;
  errBox.hidden = false;
}

function setScanStatus(message = ""): void {
  const statusBox = byId("scan-status-box");
  if (!statusBox) return;
  if (!message) {
    statusBox.hidden = true;
    statusBox.textContent = "";
    return;
  }
  statusBox.textContent = message;
  statusBox.hidden = false;
}

function renderUploadProgress(): void {
  const wrap = byId("scan-upload-wrap");
  const bar = byId<HTMLElement>("scan-upload-bar");
  const pctEl = byId("scan-upload-pct");
  const cancelBtn = byId<HTMLButtonElement>("scan-upload-cancel");
  const retryBtn = byId<HTMLButtonElement>("scan-upload-retry");
  const startBtn = byId<HTMLButtonElement>("scan-start-btn");

  if (startBtn) startBtn.disabled = uploadStatus === "uploading";
  if (!wrap) return;

  wrap.hidden = uploadStatus === "idle";
  if (bar) bar.style.width = `${uploadProgressPct}%`;
  if (pctEl) pctEl.textContent = `${uploadProgressPct}%`;
  if (cancelBtn) cancelBtn.hidden = uploadStatus !== "uploading";
  if (retryBtn) retryBtn.hidden = uploadStatus !== "failed";
}

function renderDeleteConfirmation(): void {
  const confirmBox = byId("scan-confirm-box");
  const confirmMsg = byId("scan-confirm-msg");
  if (!confirmBox || !confirmMsg) return;

  if (!pendingRemoval) {
    confirmBox.hidden = true;
    confirmMsg.textContent = "";
    return;
  }

  confirmBox.hidden = false;
  if (pendingRemoval.type === "all") {
    confirmMsg.textContent = t("scan.confirmClear");
  } else {
    const file = selectedFiles[pendingRemoval.index];
    confirmMsg.textContent = file ? `${t("scan.confirmRemove")} (${file.name})` : t("scan.confirmRemove");
  }
}

function renderSelectedFiles(): void {
  const wrap = byId("scan-files-wrap");
  const listEl = byId("scan-file-list");
  const fileLabel = byId("file-label");

  if (fileLabel) {
    if (!selectedFiles.length) {
      delete fileLabel.dataset.frozen;
      fileLabel.textContent = t("scan.fileHint");
    } else {
      fileLabel.dataset.frozen = "1";
      const count = selectedFiles.length;
      fileLabel.textContent =
        getLang() === "ar"
          ? `${count} ملفات مختارة (تحقق محلي فقط)`
          : `${count} file${count === 1 ? "" : "s"} attached (local only)`;
    }
  }

  if (!wrap || !listEl) return;

  clearChildren(listEl);

  if (!selectedFiles.length) {
    wrap.hidden = true;
    pendingRemoval = null;
    renderDeleteConfirmation();
    return;
  }

  wrap.hidden = false;

  selectedFiles.forEach((item, index) => {
    const ext = getFileExtension(item.name);
    const li = createEl("li", { className: "scan-file-item" });

    const info = createEl("div", { className: "scan-file-info" });
    const nameEl = createEl("strong", { className: "scan-file-name", text: item.name });
    const meta = createEl("span", {
      className: "scan-file-meta",
      text: `${formatFileSize(item.size)} · ${item.type || getFileTypeLabel(ext)}`,
    });
    info.append(nameEl, meta);

    const actions = createEl("div", { className: "scan-file-actions" });
    const typeBadge = createEl("span", {
      className: "scan-file-type",
      text: getFileTypeLabel(ext),
    });
    const removeBtn = createEl("button", {
      className: "tiny scan-file-remove",
      text: t("scan.removeFile"),
      attrs: {
        type: "button",
        "aria-label": `${t("scan.removeFile")}: ${item.name}`,
      },
    });
    removeBtn.addEventListener("click", () => {
      pendingRemoval = { type: "single", index };
      renderDeleteConfirmation();
    });

    actions.append(typeBadge, removeBtn);
    li.append(info, actions);
    listEl.appendChild(li);
  });

  renderDeleteConfirmation();
}

export function addAttachmentFiles(incoming: FileList | File[] | null): { acceptedCount: number; error: string } {
  if (!incoming || !incoming.length) return { acceptedCount: 0, error: "" };
  setScanError("");
  setScanStatus("");

  const { accepted, errors } = validateIncomingFiles(Array.from(incoming), selectedFiles);
  selectedFiles.push(...accepted);

  const firstError = errors[0] ?? "";
  if (firstError) setScanError(firstError);
  renderSelectedFiles();
  return { acceptedCount: accepted.length, error: firstError };
}

async function performDeletionConfirmed(): Promise<void> {
  if (!pendingRemoval) return;
  const action = pendingRemoval;
  pendingRemoval = null;

  if (action.type === "all") {
    if (attachmentsAdapter && integrationService.isFeatureApiReady("uploads") && confirmedAttachments.length) {
      try {
        for (const record of confirmedAttachments) {
          await attachmentsAdapter.deleteAttachment?.(record.id);
        }
        confirmedAttachments = [];
      } catch (error) {
        setScanError(t(mapApiErrorToI18nKey(error)));
        renderDeleteConfirmation();
        return;
      }
    }
    selectedFiles = [];
    const file = byId<HTMLInputElement>("file");
    if (file) file.value = "";
  } else {
    const removed = selectedFiles[action.index];
    if (removed && attachmentsAdapter && integrationService.isFeatureApiReady("uploads")) {
      const match = confirmedAttachments.find((rec) => rec.name === removed.name && rec.size === removed.size);
      if (match && attachmentsAdapter.deleteAttachment) {
        try {
          await attachmentsAdapter.deleteAttachment(match.id);
          confirmedAttachments = confirmedAttachments.filter((rec) => rec.id !== match.id);
        } catch (error) {
          setScanError(t(mapApiErrorToI18nKey(error)));
          renderDeleteConfirmation();
          return;
        }
      }
    }
    selectedFiles.splice(action.index, 1);
  }

  setScanError("");
  renderSelectedFiles();
}

export async function submitScanOrUpload(payload: {
  targetUrl?: string;
  snippet?: string;
  ownershipConfirmed: boolean;
  ownerType?: AttachmentOwnerScope;
}): Promise<boolean> {
  if (uploadStatus === "uploading") return false;

  setScanError("");
  setScanStatus("");

  if (!payload.ownershipConfirmed) {
    setScanError(t("scan.errOwn"));
    return false;
  }

  const urlVal = (payload.targetUrl ?? "").trim();
  const snippetVal = (payload.snippet ?? "").trim();

  if (urlVal && !isValidHttpUrl(urlVal)) {
    setScanError(t("scan.errBadUrl"));
    return false;
  }

  if (!urlVal && !selectedFiles.length && !snippetVal) {
    setScanError(t("scan.errNoInput"));
    return false;
  }

  lastSubmitInput = {
    targetUrl: urlVal || undefined,
    snippet: snippetVal || undefined,
    ownershipConfirmed: payload.ownershipConfirmed,
    ownerType: payload.ownerType ?? "audit",
  };

  if (attachmentsAdapter && integrationService.isFeatureApiReady("uploads")) {
    activeUploadController?.abort();
    const controller = new AbortController();
    activeUploadController = controller;
    uploadStatus = "uploading";
    uploadProgressPct = 0;
    renderUploadProgress();

    try {
      const result = await attachmentsAdapter.uploadFiles({
        files: [...selectedFiles],
        targetUrl: lastSubmitInput.targetUrl,
        snippet: lastSubmitInput.snippet,
        ownershipConfirmed: lastSubmitInput.ownershipConfirmed,
        ownerType: lastSubmitInput.ownerType,
        signal: controller.signal,
        onUploadProgress: (loaded, total) => {
          uploadProgressPct = total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0;
          renderUploadProgress();
        },
      });
      if (controller.signal.aborted) return false;

      const rec = assertRecord(result, "upload response");
      const rawAttachments = assertArray(rec.attachments, "uploaded attachments");
      rawAttachments.forEach((att) => {
        assertRecord(att, "uploaded attachment item");
      });

      confirmedAttachments = rawAttachments as AttachmentRecord[];
      activeAuditId = rec.scanId ? toSafeString(rec.scanId).trim() || null : null;
      uploadStatus = "uploaded";
      uploadProgressPct = 100;
      renderUploadProgress();
      setScanStatus(t("scan.uploadSuccess"));
      showToast(t("scan.uploadSuccess"), 3200);
      show("progress");
      if (activeAuditId && auditProgressAdapter && integrationService.isFeatureApiReady("uploads")) {
        startAuditProgressPolling(activeAuditId);
      }
      return true;
    } catch (error) {
      uploadStatus = "failed";
      renderUploadProgress();
      const errMsg = (error as ApiClientError)?.isAborted
        ? t("err.aborted")
        : t(mapApiErrorToI18nKey(error));
      setScanError(errMsg);
      return false;
    }
  }

  // Local demonstration preview — never uploads files or runs network probes.
  setScanStatus(t("scan.validReady"));
  showToast(t("scan.validReady"), 3200);
  show("progress");
  return true;
}

function setProgressError(message = ""): void {
  const errBox = byId("prog-error-box");
  if (!errBox) return;
  if (!message) {
    errBox.hidden = true;
    errBox.textContent = "";
    return;
  }
  errBox.textContent = message;
  errBox.hidden = false;
}

function validateAuditProgressData(raw: unknown): AuditProgressData {
  const rec = assertRecord(raw, "audit progress");
  const auditId = toSafeString(rec.auditId).trim();
  const status = toSafeString(rec.status) as AuditRunStatus;
  if (!auditId || !["running", "completed", "failed", "cancelled"].includes(status)) {
    throw createInvalidResponseError("Invalid audit progress payload");
  }
  const stagesRaw = assertArray(rec.stages, "audit stages");
  const logsRaw = assertArray(rec.logs, "audit logs");

  return {
    auditId,
    target: toSafeString(rec.target, "—"),
    status,
    overallPercent: Math.min(100, toNonNegativeInt(rec.overallPercent, 0)),
    elapsedLabel: toSafeString(rec.elapsedLabel, "00:00:00"),
    markedCount: toNonNegativeInt(rec.markedCount, 0),
    stages: stagesRaw.map((item) => {
      const stage = assertRecord(item, "audit stage");
      return {
        label: toSafeString(stage.label),
        labelAr: stage.labelAr !== undefined ? toSafeString(stage.labelAr) : undefined,
        done: toBooleanFlag(stage.done, false),
      };
    }),
    logs: logsRaw.map((item) => {
      const entry = assertRecord(item, "audit log entry");
      return {
        time: toSafeString(entry.time),
        message: toSafeString(entry.message),
        messageAr: entry.messageAr !== undefined ? toSafeString(entry.messageAr) : undefined,
      };
    }),
    reportId: rec.reportId !== undefined ? toSafeString(rec.reportId).trim() || undefined : undefined,
  };
}

export function renderAuditProgress(data: AuditProgressData): void {
  const lang = getLang();
  const targetEl = byId("prog-target");
  const badgeEl = byId("prog-badge");
  const pipelineEl = byId("prog-pipeline");
  const pctEl = byId("prog-overall-pct");
  const barEl = byId<HTMLElement>("prog-overall-bar");
  const elapsedEl = byId("prog-elapsed");
  const markedEl = byId("prog-marked");
  const logEl = byId("prog-log");
  const reportBtn = byId<HTMLButtonElement>("prog-report-btn");

  if (targetEl) targetEl.textContent = data.target;
  if (badgeEl) {
    badgeEl.className =
      data.status === "completed"
        ? "badge ok"
        : data.status === "failed" || data.status === "cancelled"
          ? "badge fail"
          : "badge";
    badgeEl.textContent =
      data.status === "running"
        ? t("st.progress")
        : t(`st.${data.status}`);
  }

  if (pipelineEl) {
    clearChildren(pipelineEl);
    data.stages.forEach((stage) => {
      const row = createEl("div", { className: stage.done ? "pipe" : "pipe wait" });
      row.append(
        createEl("span", { className: "n", text: stage.done ? "✓" : "·" }),
        createEl("span", { text: lang === "ar" && stage.labelAr ? stage.labelAr : stage.label })
      );
      pipelineEl.appendChild(row);
    });
  }

  if (pctEl) pctEl.textContent = `${data.overallPercent}%`;
  if (barEl) barEl.style.width = `${data.overallPercent}%`;
  if (elapsedEl) elapsedEl.textContent = data.elapsedLabel;
  if (markedEl) markedEl.textContent = String(data.markedCount);

  if (logEl) {
    clearChildren(logEl);
    data.logs.forEach((entry) => {
      const row = createEl("div");
      row.append(
        createEl("em", { text: entry.time }),
        createEl("span", { text: lang === "ar" && entry.messageAr ? entry.messageAr : entry.message })
      );
      logEl.appendChild(row);
    });
  }

  if (reportBtn) {
    reportBtn.disabled = data.status === "failed" || data.status === "cancelled";
  }

  if (data.status === "failed") {
    setProgressError(t("prog.errorLoad"));
  } else {
    setProgressError("");
  }
}

export async function loadAuditProgress(auditId: string): Promise<AuditProgressData | null> {
  if (!auditProgressAdapter || !integrationService.isFeatureApiReady("uploads")) {
    return null;
  }

  activeProgressController?.abort();
  const controller = new AbortController();
  activeProgressController = controller;

  try {
    const raw = await auditProgressAdapter.getAuditProgress(auditId, controller.signal);
    if (controller.signal.aborted) return null;

    const validated = validateAuditProgressData(raw);
    renderAuditProgress(validated);
    if (validated.status !== "running") {
      stopAuditProgressPolling();
    }
    return validated;
  } catch (error) {
    if ((error as ApiClientError)?.isAborted) return null;
    stopAuditProgressPolling();
    setProgressError(t(mapApiErrorToI18nKey(error)));
    return null;
  }
}

export function startAuditProgressPolling(auditId: string): void {
  stopAuditProgressPolling();
  if (!auditProgressAdapter || !integrationService.isFeatureApiReady("uploads")) return;

  activeAuditId = auditId;
  void loadAuditProgress(auditId);

  progressPollTimer = setInterval(() => {
    if (!activeAuditId) {
      stopAuditProgressPolling();
      return;
    }
    void loadAuditProgress(activeAuditId);
  }, AUDIT_PROGRESS_POLL_INTERVAL_MS);
}

export function syncScanLocale(): void {
  renderSelectedFiles();
  renderUploadProgress();
}

export function initScanFeature(): void {
  const drop = byId("drop");
  const file = byId<HTMLInputElement>("file");
  const clearBtn = byId("scan-files-clear");
  const startBtn = byId("scan-start-btn");
  const urlInput = byId<HTMLInputElement>("target-url");
  const snippetInput = byId<HTMLTextAreaElement>("snippet");
  const ownCheck = byId<HTMLInputElement>("own");

  drop?.addEventListener("dragover", (event) => {
    event.preventDefault();
    drop.classList.add("is-hot");
  });

  drop?.addEventListener("dragleave", () => {
    drop.classList.remove("is-hot");
  });

  drop?.addEventListener("drop", (event) => {
    event.preventDefault();
    drop.classList.remove("is-hot");
    addAttachmentFiles(event.dataTransfer?.files ?? null);
  });

  drop?.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      file?.click();
    }
  });

  file?.addEventListener("change", () => {
    addAttachmentFiles(file.files);
    file.value = "";
  });

  clearBtn?.addEventListener("click", () => {
    if (!selectedFiles.length) return;
    pendingRemoval = { type: "all" };
    renderDeleteConfirmation();
  });

  byId("scan-confirm-yes")?.addEventListener("click", () => {
    void performDeletionConfirmed();
  });

  byId("scan-confirm-no")?.addEventListener("click", () => {
    pendingRemoval = null;
    renderDeleteConfirmation();
  });

  byId("scan-upload-cancel")?.addEventListener("click", () => {
    activeUploadController?.abort();
  });

  byId("scan-upload-retry")?.addEventListener("click", () => {
    if (lastSubmitInput) {
      void submitScanOrUpload(lastSubmitInput);
    }
  });

  startBtn?.addEventListener("click", () => {
    void submitScanOrUpload({
      targetUrl: urlInput?.value ?? "",
      snippet: snippetInput?.value ?? "",
      ownershipConfirmed: ownCheck ? ownCheck.checked : true,
      ownerType: "audit",
    }).then((ok) => {
      if (!ok && ownCheck && !ownCheck.checked) {
        ownCheck.focus();
      }
    });
  });

  if (!scanRouteListenerBound) {
    scanRouteListenerBound = true;
    onRouteChange((screen) => {
      if (screen !== "progress") {
        stopAuditProgressPolling();
      }
    });
  }

  renderSelectedFiles();
  renderUploadProgress();
}
