export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function byId<T extends HTMLElement = HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

export function qs<T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T | null {
  return root.querySelector(selector) as T | null;
}

export function qsa<T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T[] {
  return Array.from(root.querySelectorAll(selector)) as T[];
}

export function setFieldError(input: Element | null, errEl: HTMLElement | null, message = ""): boolean {
  const wrap = input?.closest(".auth-input-wrap") ?? null;
  if (message) {
    if (errEl) {
      errEl.textContent = message;
      errEl.hidden = false;
    }
    wrap?.classList.add("has-error");
    return false;
  }
  if (errEl) errEl.hidden = true;
  wrap?.classList.remove("has-error");
  return true;
}

export function setButtonLoading(btn: HTMLButtonElement | null, isLoading: boolean, labelText?: string): void {
  if (!btn) return;
  btn.disabled = isLoading;
  const spinner = btn.querySelector<HTMLElement>(".btn-spinner");
  const label = btn.querySelector<HTMLElement>(".btn-text");
  if (spinner) spinner.hidden = !isLoading;
  if (label && labelText) label.textContent = labelText;
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;

export function showToast(msg: string, duration = 3200): void {
  const toast = byId("auth-toast");
  const toastMsg = byId("auth-toast-msg");
  if (!toast || !toastMsg) return;
  toastMsg.textContent = msg;
  toast.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, duration);
}

export function clearChildren(el: Element | null): void {
  if (!el) return;
  while (el.firstChild) {
    el.removeChild(el.firstChild);
  }
}

export function createEl<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  options: {
    className?: string;
    text?: string;
    attrs?: Record<string, string>;
  } = {}
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (options.className) el.className = options.className;
  if (options.text !== undefined) el.textContent = options.text;
  if (options.attrs) {
    Object.entries(options.attrs).forEach(([k, v]) => {
      el.setAttribute(k, v);
    });
  }
  return el;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

