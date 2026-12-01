import { byId, clearChildren, createEl, formatFileSize, showToast } from "../core/dom-helpers.ts";
import { getLang, t } from "../core/i18n.ts";
import { show } from "../core/router.ts";

const ALLOWED_EXTENSIONS = new Set([".py", ".js", ".jsx", ".ts"]);
const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB local validation limit
const MAX_FILES_COUNT = 10;

let selectedFiles: File[] = [];

function getFileExtension(filename: string): string {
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
      selectedFiles.splice(index, 1);
      setScanError("");
      renderSelectedFiles();
    });

    actions.append(typeBadge, removeBtn);
    li.append(info, actions);
    listEl.appendChild(li);
  });
}

function addFiles(incoming: FileList | null): void {
  if (!incoming || !incoming.length) return;
  setScanError("");
  setScanStatus("");

  const errors: string[] = [];

  for (const item of Array.from(incoming)) {
    const ext = getFileExtension(item.name);
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      errors.push(`${item.name}: ${t("scan.errType")}`);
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
    if (selectedFiles.length >= MAX_FILES_COUNT) {
      errors.push(t("scan.errMaxFiles"));
      break;
    }

    const alreadyAdded = selectedFiles.some(
      (existing) =>
        existing.name === item.name &&
        existing.size === item.size &&
        existing.lastModified === item.lastModified
    );
    if (!alreadyAdded) {
      selectedFiles.push(item);
    }
  }

  if (errors.length) {
    setScanError(errors[0]);
  }
  renderSelectedFiles();
}

function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function syncScanLocale(): void {
  renderSelectedFiles();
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
    addFiles(event.dataTransfer?.files ?? null);
  });

  drop?.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      file?.click();
    }
  });

  file?.addEventListener("change", () => {
    addFiles(file.files);
    file.value = "";
  });

  clearBtn?.addEventListener("click", () => {
    selectedFiles = [];
    if (file) file.value = "";
    setScanError("");
    setScanStatus("");
    renderSelectedFiles();
  });

  startBtn?.addEventListener("click", () => {
    setScanError("");
    setScanStatus("");

    if (ownCheck && !ownCheck.checked) {
      setScanError(t("scan.errOwn"));
      ownCheck.focus();
      return;
    }

    const urlVal = urlInput?.value.trim() ?? "";
    const snippetVal = snippetInput?.value.trim() ?? "";

    if (urlVal && !isValidHttpUrl(urlVal)) {
      setScanError(t("scan.errBadUrl"));
      urlInput?.focus();
      return;
    }

    if (!urlVal && !selectedFiles.length && !snippetVal) {
      setScanError(t("scan.errNoInput"));
      return;
    }

    setScanStatus(t("scan.validReady"));
    showToast(t("scan.validReady"), 3200);
    show("progress");
  });

  renderSelectedFiles();
}
