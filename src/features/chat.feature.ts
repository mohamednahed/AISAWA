import type { SupportedLang } from "../core/config.ts";
import { byId, clearChildren, createEl } from "../core/dom-helpers.ts";
import { getLang, t } from "../core/i18n.ts";
import {
  assertArray,
  assertRecord,
  createInvalidResponseError,
  toSafeString,
} from "../core/transformers.ts";
import { mapApiErrorToI18nKey, type ApiClientError } from "../services/api-client.ts";
import type {
  ChatAdapter,
  ChatMessageItem,
  ChatThreadSummary,
} from "../services/contracts.ts";
import { integrationService } from "../services/integration.service.ts";
import { sessionService } from "../services/session.service.ts";

export type ChatThreadId = string;

const MAX_MESSAGE_CHARS = 1000;

const INITIAL_DEMO_THREADS: ChatThreadSummary[] = [
  { id: "sqli", title: "Login finding", titleAr: "نتيجة تسجيل الدخول", badge: "SQLi", findingId: "sqli", isDemo: true },
  { id: "xss", title: "Search box", titleAr: "مربع البحث", badge: "XSS", findingId: "xss", isDemo: true },
  { id: "csrf", title: "Profile update", titleAr: "تحديث الحساب", badge: "CSRF", findingId: "csrf", isDemo: true },
];

const INITIAL_DEMO_MESSAGES: Record<string, ChatMessageItem[]> = {
  sqli: [
    { id: "m-sqli-1", role: "you", textKey: "chat.you", time: "10:42", status: "sent" },
    { id: "m-sqli-2", role: "ai", textKey: "chat.ai", time: "10:42", status: "sent" },
  ],
  xss: [
    {
      id: "m-xss-1",
      role: "you",
      textEn: "How can reflected XSS in search.js affect users?",
      textAr: "كيف يؤثر نص XSS المنعكس في search.js على المستخدمين؟",
      time: "10:45",
      status: "sent",
    },
    {
      id: "m-xss-2",
      role: "ai",
      textEn:
        "Inserting query parameters with innerHTML runs untrusted script in the browser. Replacing it with textContent keeps output safe as plain text.",
      textAr:
        "إدراج معاملات البحث عبر innerHTML يشغّل شيفرة غير موثوقة في المتصفح. استبداله بـ textContent يبقي المخرج نصًا آمنًا فقط.",
      time: "10:45",
      status: "sent",
    },
  ],
  csrf: [
    {
      id: "m-csrf-1",
      role: "you",
      textEn: "Why does profile update need a CSRF token?",
      textAr: "لماذا يحتاج تحديث الملف الشخصي إلى رمز CSRF؟",
      time: "10:48",
      status: "sent",
    },
    {
      id: "m-csrf-2",
      role: "ai",
      textEn:
        "Without a per-session token check and SameSite cookie settings, another site could submit a hidden POST form using the signed-in browser session.",
      textAr:
        "بدون التحقق من رمز الجلسة وخصائص SameSite، يمكن لموقع خارجي إرسال نموذج مخفي باسم جلسة المستخدم المسجّل.",
      time: "10:48",
      status: "sent",
    },
  ],
};

let chatAdapter: ChatAdapter | null = null;
let threads: ChatThreadSummary[] = INITIAL_DEMO_THREADS.map((item) => ({ ...item }));
let threadStore: Record<string, ChatMessageItem[]> = cloneInitialMessages();
let activeThread: ChatThreadId = "sqli";
let isSending = false;
let inFlightClientMsgId: string | null = null;
let replyTimer: ReturnType<typeof setTimeout> | null = null;
let messageSequence = 0;
let chatListenersBound = false;

function cloneInitialMessages(): Record<string, ChatMessageItem[]> {
  const copy: Record<string, ChatMessageItem[]> = {};
  Object.entries(INITIAL_DEMO_MESSAGES).forEach(([key, items]) => {
    copy[key] = items.map((msg) => ({ ...msg }));
  });
  return copy;
}

export function setChatAdapter(adapter: ChatAdapter | null): void {
  chatAdapter = adapter;
}

export function resetChatState(): void {
  if (replyTimer) {
    clearTimeout(replyTimer);
    replyTimer = null;
  }
  threads = INITIAL_DEMO_THREADS.map((item) => ({ ...item }));
  threadStore = cloneInitialMessages();
  activeThread = "sqli";
  isSending = false;
  inFlightClientMsgId = null;
  messageSequence = 0;
}

function validateThreadSummary(raw: unknown): ChatThreadSummary {
  const rec = assertRecord(raw, "chat thread");
  const id = toSafeString(rec.id).trim();
  if (!id) {
    throw createInvalidResponseError("Chat thread missing id");
  }
  return rec as unknown as ChatThreadSummary;
}

function validateChatMessage(raw: unknown): ChatMessageItem {
  const rec = assertRecord(raw, "chat message");
  const id = toSafeString(rec.id).trim();
  const role = toSafeString(rec.role);
  if (!id || (role !== "you" && role !== "ai")) {
    throw createInvalidResponseError("Chat message missing valid id/role");
  }
  return rec as unknown as ChatMessageItem;
}

export async function loadChatThreads(): Promise<void> {
  if (!chatAdapter || !integrationService.isFeatureApiReady("assistant")) {
    return;
  }
  setChatError("");
  try {
    const rawList = await chatAdapter.listThreads();
    const validated = assertArray(rawList, "chat threads").map(validateThreadSummary);
    threads = validated;
    if (threads.length > 0 && !threads.some((item) => item.id === activeThread)) {
      activeThread = threads[0].id;
    }
    renderActiveThread();
  } catch (error) {
    if ((error as ApiClientError)?.isAborted) return;
    setChatError(t(mapApiErrorToI18nKey(error)));
  }
}

export function getChatThreads(): readonly ChatThreadSummary[] {
  return threads.map((item) => ({ ...item }));
}

export function getActiveChatMessages(): readonly ChatMessageItem[] {
  return (threadStore[activeThread] ?? []).map((msg) => ({ ...msg }));
}

function formatCurrentTime(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function resolveMessageText(msg: ChatMessageItem, lang: SupportedLang): string {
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

function appendPlainTextWithCodeBlocks(container: HTMLElement, text: string): void {
  const fenceRe = /```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = fenceRe.exec(text)) !== null) {
    const before = text.slice(lastIdx, match.index);
    if (before) {
      container.appendChild(createEl("span", { className: "bubble-text-seg", text: before }));
    }
    const pre = createEl("pre", { className: "bubble-code", text: match[2].trimEnd() });
    container.appendChild(pre);
    lastIdx = fenceRe.lastIndex;
  }

  const tail = text.slice(lastIdx);
  if (tail || lastIdx === 0) {
    container.appendChild(createEl("span", { className: "bubble-text-seg", text: tail }));
  }
}

function renderThreadSidebar(): void {
  const listEl = byId("chat-threads-list");
  if (!listEl) return;

  clearChildren(listEl);
  const lang = getLang();

  threads.forEach((thread) => {
    const btn = createEl("button", {
      className: thread.id === activeThread ? "is-on" : "",
      attrs: {
        type: "button",
        "data-thread": thread.id,
      },
    });

    const label = createEl("span", {
      text: lang === "ar" && thread.titleAr ? thread.titleAr : thread.title,
    });
    const badge = createEl("small", {
      text: thread.badge,
    });
    btn.append(label, badge);

    btn.addEventListener("click", () => {
      void selectChatThread(thread.id);
    });

    listEl.appendChild(btn);
  });
}

function renderContextIndicator(): void {
  const contextEl = byId("chat-context-pill");
  if (!contextEl) return;
  const activeMeta = threads.find((item) => item.id === activeThread);
  if (!activeMeta || (!activeMeta.reportId && !activeMeta.findingId)) {
    contextEl.hidden = true;
    contextEl.textContent = "";
    return;
  }
  const refLabel = activeMeta.findingId ?? activeMeta.reportId ?? "";
  contextEl.textContent = `${t("chat.contextPrefix")}: ${refLabel.toUpperCase()}`;
  contextEl.hidden = false;
}

function renderActiveThread(): void {
  const threadEl = byId("thread");
  const emptyEl = byId("chat-empty-state");
  const sendBtn = byId<HTMLButtonElement>("chat-send-btn");

  renderThreadSidebar();
  renderContextIndicator();

  if (!threadEl) return;

  const lang = getLang();
  const messages = threadStore[activeThread] ?? [];
  clearChildren(threadEl);

  const hasContent = messages.length > 0 || isSending;
  if (emptyEl) emptyEl.hidden = hasContent;
  threadEl.hidden = !hasContent;

  messages.forEach((msg) => {
    const bubble = createEl("div", {
      className: [
        "bubble",
        msg.role === "you" ? "you" : "ai",
        msg.status === "failed" ? "is-failed" : "",
      ]
        .filter(Boolean)
        .join(" "),
    });

    const meta = createEl("div", { className: "bubble-meta" });
    const sender = createEl("span", {
      className: "bubble-sender",
      text: msg.role === "you" ? t("chat.senderYou") : t("chat.senderAi"),
    });
    const timeEl = createEl("time", { className: "bubble-time", text: msg.time });
    meta.append(sender, timeEl);

    const body = createEl("div", { className: "bubble-body" });
    appendPlainTextWithCodeBlocks(body, resolveMessageText(msg, lang));

    bubble.append(meta, body);

    if (msg.status === "failed") {
      const failBar = createEl("div", { className: "bubble-fail-bar" });
      const errLabel = createEl("span", {
        className: "bubble-fail-text",
        text: msg.errorMessage || t("chat.sendFailed"),
      });
      const retryBtn = createEl("button", {
        className: "tiny bubble-retry-btn",
        text: t("chat.retry"),
        attrs: { type: "button" },
      });
      retryBtn.disabled = isSending;
      retryBtn.addEventListener("click", () => {
        void retryFailedMessage(msg.id);
      });
      failBar.append(errLabel, retryBtn);
      bubble.appendChild(failBar);
    }

    threadEl.appendChild(bubble);
  });

  if (isSending) {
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

  if (sendBtn) sendBtn.disabled = isSending;
  threadEl.scrollTop = threadEl.scrollHeight;
}

export async function createNewConversation(context?: {
  title?: string;
  reportId?: string;
  findingId?: string;
}): Promise<ChatThreadSummary> {
  if (replyTimer) {
    clearTimeout(replyTimer);
    replyTimer = null;
  }
  isSending = false;
  inFlightClientMsgId = null;
  setChatError("");

  if (chatAdapter && integrationService.isFeatureApiReady("assistant")) {
    try {
      const createdRaw = await chatAdapter.createThread(context);
      const created = validateThreadSummary(createdRaw);
      threads = [created, ...threads];
      threadStore[created.id] = [];
      activeThread = created.id;
      renderActiveThread();
      return created;
    } catch (error) {
      setChatError(t(mapApiErrorToI18nKey(error)));
      throw error;
    }
  }

  messageSequence += 1;
  const newId = `local-thread-${messageSequence}`;
  const created: ChatThreadSummary = {
    id: newId,
    title: context?.title || t("chat.newTitle"),
    titleAr: context?.title || t("chat.newTitle"),
    badge: context?.findingId ? context.findingId.toUpperCase() : "Demo",
    reportId: context?.reportId,
    findingId: context?.findingId,
    isDemo: true,
  };
  threads = [created, ...threads];
  threadStore[newId] = [];
  activeThread = newId;
  renderActiveThread();
  return created;
}

export async function selectChatThread(threadId: ChatThreadId): Promise<void> {
  const exists = threads.some((item) => item.id === threadId);
  if (!exists) return;

  if (replyTimer) {
    clearTimeout(replyTimer);
    replyTimer = null;
  }
  isSending = false;
  inFlightClientMsgId = null;
  activeThread = threadId;
  setChatError("");

  if (chatAdapter && integrationService.isFeatureApiReady("assistant")) {
    try {
      const rawMessages = await chatAdapter.getMessages(threadId);
      threadStore[threadId] = assertArray(rawMessages, "chat messages").map(validateChatMessage);
    } catch (error) {
      if (!(error as ApiClientError)?.isAborted) {
        setChatError(t(mapApiErrorToI18nKey(error)));
      }
    }
  }

  renderActiveThread();
}

async function dispatchMessage(msg: ChatMessageItem): Promise<void> {
  if (isSending) return;
  if (inFlightClientMsgId && inFlightClientMsgId === msg.clientMessageId) return;

  const clientMsgId = msg.clientMessageId ?? `cmsg-${Date.now()}-${++messageSequence}`;
  msg.clientMessageId = clientMsgId;
  msg.status = "pending";
  msg.errorMessage = undefined;

  isSending = true;
  inFlightClientMsgId = clientMsgId;
  setChatError("");
  renderActiveThread();

  if (chatAdapter && integrationService.isFeatureApiReady("assistant")) {
    const meta = threads.find((item) => item.id === activeThread);
    try {
      const rawReply = await chatAdapter.sendMessage({
        threadId: activeThread,
        content: msg.customText ?? "",
        clientMessageId: clientMsgId,
        lang: getLang(),
        reportId: meta?.reportId,
        findingId: meta?.findingId,
      });
      const reply = validateChatMessage(rawReply);
      msg.status = "sent";
      isSending = false;
      inFlightClientMsgId = null;
      threadStore[activeThread].push(reply);
      renderActiveThread();
    } catch (error) {
      isSending = false;
      inFlightClientMsgId = null;
      msg.status = "failed";
      const errMsg = t(mapApiErrorToI18nKey(error));
      msg.errorMessage = errMsg;
      setChatError(errMsg);
      renderActiveThread();
    }
    return;
  }

  // Local demonstration response only — never connects to Qwen directly.
  replyTimer = setTimeout(() => {
    msg.status = "sent";
    isSending = false;
    inFlightClientMsgId = null;
    replyTimer = null;
    threadStore[activeThread].push({
      id: `ai-${++messageSequence}`,
      role: "ai",
      textKey: "chat.reply",
      time: formatCurrentTime(),
      status: "sent",
    });
    renderActiveThread();
  }, 420);
}

export async function retryFailedMessage(messageId: string): Promise<void> {
  const messages = threadStore[activeThread] ?? [];
  const target = messages.find((item) => item.id === messageId && item.status === "failed");
  if (!target || isSending) return;
  await dispatchMessage(target);
}

export async function submitChatPrompt(rawText: string): Promise<boolean> {
  if (isSending) return false;

  const text = rawText.trim();
  if (!text) {
    setChatError(t("chat.errEmpty"));
    return false;
  }

  if (text.length > MAX_MESSAGE_CHARS) {
    setChatError(t("chat.errTooLong"));
    return false;
  }

  const clientMessageId = `cmsg-${Date.now()}-${++messageSequence}`;
  if (inFlightClientMsgId === clientMessageId) return false;

  const userMsg: ChatMessageItem = {
    id: `msg-${messageSequence}`,
    clientMessageId,
    role: "you",
    customText: text,
    time: formatCurrentTime(),
    status: "pending",
  };

  if (!threadStore[activeThread]) {
    threadStore[activeThread] = [];
  }
  threadStore[activeThread].push(userMsg);

  await dispatchMessage(userMsg);
  return true;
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
  byId("chat-new-btn")?.addEventListener("click", () => {
    void createNewConversation();
  });

  byId("chat-clear-btn")?.addEventListener("click", () => {
    if (replyTimer) {
      clearTimeout(replyTimer);
      replyTimer = null;
    }
    isSending = false;
    inFlightClientMsgId = null;
    threadStore[activeThread] = [];
    setChatError("");
    renderActiveThread();
  });

  byId("chat-input")?.addEventListener("input", () => {
    setChatError("");
  });

  byId("chat-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const input = byId<HTMLInputElement>("chat-input");
    if (!input || isSending) return;

    const currentText = input.value;
    void submitChatPrompt(currentText).then((accepted) => {
      if (accepted) {
        input.value = "";
      } else {
        input.focus();
      }
    });
  });

  if (!chatListenersBound) {
    chatListenersBound = true;
    sessionService.onSessionChange((state) => {
      if (state.isAuthenticated) {
        void loadChatThreads();
      }
    });
  }

  renderActiveThread();
}
