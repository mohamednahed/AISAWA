import type { SupportedLang } from "../core/config.ts";
import { byId, clearChildren, createEl, qsa } from "../core/dom-helpers.ts";
import { getLang, t } from "../core/i18n.ts";

export type ChatThreadId = "sqli" | "xss" | "csrf";

interface ChatMessage {
  role: "you" | "ai";
  textEn?: string;
  textAr?: string;
  textKey?: string;
  customText?: string;
  time: string;
}

const MAX_MESSAGE_CHARS = 1000;

const threadStore: Record<ChatThreadId, ChatMessage[]> = {
  sqli: [
    { role: "you", textKey: "chat.you", time: "10:42" },
    { role: "ai", textKey: "chat.ai", time: "10:42" },
  ],
  xss: [
    {
      role: "you",
      textEn: "How can reflected XSS in search.js affect users?",
      textAr: "كيف يؤثر نص XSS المنعكس في search.js على المستخدمين؟",
      time: "10:45",
    },
    {
      role: "ai",
      textEn:
        "Inserting query parameters with innerHTML runs untrusted script in the browser. Replacing it with textContent keeps output safe as plain text.",
      textAr:
        "إدراج معاملات البحث عبر innerHTML يشغّل شيفرة غير موثوقة في المتصفح. استبداله بـ textContent يبقي المخرج نصًا آمنًا فقط.",
      time: "10:45",
    },
  ],
  csrf: [
    {
      role: "you",
      textEn: "Why does profile update need a CSRF token?",
      textAr: "لماذا يحتاج تحديث الملف الشخصي إلى رمز CSRF؟",
      time: "10:48",
    },
    {
      role: "ai",
      textEn:
        "Without a per-session token check and SameSite cookie settings, another site could submit a hidden POST form using the signed-in browser session.",
      textAr:
        "بدون التحقق من رمز الجلسة وخصائص SameSite، يمكن لموقع خارجي إرسال نموذج مخفي باسم جلسة المستخدم المسجّل.",
      time: "10:48",
    },
  ],
};

let activeThread: ChatThreadId = "sqli";
let isTyping = false;
let replyTimer: ReturnType<typeof setTimeout> | null = null;

function formatCurrentTime(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function resolveMessageText(msg: ChatMessage, lang: SupportedLang): string {
  if (msg.customText !== undefined) return msg.customText;
  if (msg.textKey) return t(msg.textKey);
  return lang === "ar" ? msg.textAr ?? "" : msg.textEn ?? "";
}

function setChatError(message = ""): void {
  const errBox = byId("chat-error-box");
  if (!errBox) return;
  if (!message) {
    errBox.hidden = true;
    errBox.textContent = "";
    return;
  }
  errBox.textContent = message;
  errBox.hidden = false;
}

function renderActiveThread(): void {
  const threadEl = byId("thread");
  const emptyEl = byId("chat-empty-state");
  const sendBtn = byId<HTMLButtonElement>("chat-send-btn");
  if (!threadEl) return;

  const lang = getLang();
  const messages = threadStore[activeThread] ?? [];
  clearChildren(threadEl);

  const hasContent = messages.length > 0 || isTyping;
  if (emptyEl) emptyEl.hidden = hasContent;
  threadEl.hidden = !hasContent;

  messages.forEach((msg) => {
    const bubble = createEl("div", {
      className: msg.role === "you" ? "bubble you" : "bubble ai",
    });

    const meta = createEl("div", { className: "bubble-meta" });
    const sender = createEl("span", {
      className: "bubble-sender",
      text: msg.role === "you" ? t("chat.senderYou") : t("chat.senderAi"),
    });
    const timeEl = createEl("time", { className: "bubble-time", text: msg.time });
    meta.append(sender, timeEl);

    const body = createEl("div", {
      className: "bubble-body",
      text: resolveMessageText(msg, lang),
    });

    bubble.append(meta, body);
    threadEl.appendChild(bubble);
  });

  if (isTyping) {
    const typingBubble = createEl("div", {
      className: "bubble ai bubble-typing",
      attrs: { role: "status", "aria-live": "polite" },
    });
    const dots = createEl("span", { className: "typing-dots", attrs: { "aria-hidden": "true" } });
    dots.append(createEl("i"), createEl("i"), createEl("i"));
    const label = createEl("span", { text: t("chat.thinking") });
    typingBubble.append(dots, label);
    threadEl.appendChild(typingBubble);
  }

  if (sendBtn) sendBtn.disabled = isTyping;
  threadEl.scrollTop = threadEl.scrollHeight;
}

export function selectChatThread(threadId: ChatThreadId): void {
  if (!(threadId in threadStore)) return;
  if (replyTimer) {
    clearTimeout(replyTimer);
    replyTimer = null;
  }
  isTyping = false;
  activeThread = threadId;
  setChatError("");

  qsa<HTMLButtonElement>("[data-thread]").forEach((btn) => {
    btn.classList.toggle("is-on", btn.dataset.thread === threadId);
  });

  renderActiveThread();
}

export function fillChatPrompt(promptBtn: HTMLElement): void {
  const input = byId<HTMLInputElement>("chat-input");
  if (!input) return;
  input.value = promptBtn.dataset.prompt ?? "";
  setChatError("");
  input.focus();
}

export function syncChatLocale(): void {
  renderActiveThread();
}

export function initChatFeature(): void {
  qsa<HTMLButtonElement>("[data-thread]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.thread as ChatThreadId | undefined;
      if (id) selectChatThread(id);
    });
  });

  byId("chat-clear-btn")?.addEventListener("click", () => {
    if (replyTimer) {
      clearTimeout(replyTimer);
      replyTimer = null;
    }
    isTyping = false;
    threadStore[activeThread] = [];
    setChatError("");
    renderActiveThread();
  });

  byId("chat-input")?.addEventListener("input", () => {
    setChatError("");
  });

  byId("chat-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (isTyping) return;

    const input = byId<HTMLInputElement>("chat-input");
    if (!input) return;

    const text = input.value.trim();
    if (!text) {
      setChatError(t("chat.errEmpty"));
      input.focus();
      return;
    }

    if (text.length > MAX_MESSAGE_CHARS) {
      setChatError(t("chat.errTooLong"));
      input.focus();
      return;
    }

    setChatError("");
    const nowTime = formatCurrentTime();
    threadStore[activeThread].push({
      role: "you",
      customText: text,
      time: nowTime,
    });

    input.value = "";
    isTyping = true;
    renderActiveThread();

    // Local demonstration response only — never connects to Qwen or external LLM APIs.
    replyTimer = setTimeout(() => {
      isTyping = false;
      replyTimer = null;
      threadStore[activeThread].push({
        role: "ai",
        textKey: "chat.reply",
        time: formatCurrentTime(),
      });
      renderActiveThread();
    }, 420);
  });

  renderActiveThread();
}
