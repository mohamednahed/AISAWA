import { byId, clearChildren, createEl, qs, qsa } from "../core/dom-helpers.ts";
import { getLang, t } from "../core/i18n.ts";
import { show } from "../core/router.ts";
import {
  assertArray,
  assertRecord,
  toBooleanFlag,
  toNonNegativeInt,
} from "../core/transformers.ts";
import {
  mapApiErrorToI18nKey,
  type ApiClientError,
} from "../services/api-client.ts";
import type {
  NotificationCategory,
  NotificationItem,
  NotificationsAdapter,
} from "../services/contracts.ts";
import { integrationService } from "../services/integration.service.ts";
import { sessionService } from "../services/session.service.ts";

export type NotificationStatus = "ready" | "loading" | "error";

export const NOTIFICATIONS_POLL_INTERVAL_MS = 30000;

export const LOCAL_DEMO_NOTIFICATIONS: readonly NotificationItem[] = [
  {
    id: "demo-n1",
    category: "critical",
    eventType: "audit_completed",
    title: "Critical SQL Injection in login endpoint",
    titleAr: "ثغرة حقن SQL حرجة في نقطة تسجيل الدخول",
    pillLabel: "Critical · High Strength",
    pillLabelAr: "حرج · خطورة عالية",
    description:
      "Intelligent static analysis identified unvalidated user parameters within the database query at `/api/v1/auth/login`, permitting authentication bypass and unauthorized DB extraction.",
    descriptionAr:
      "رصد التحليل الثابت الذكي معاملات غير مفلترة داخل استعلام قاعدة البيانات في `/api/v1/auth/login`، مما يتيح تجاوز المصادقة واستخراج البيانات.",
    targetSummary: "POST /api/v1/auth/login · Python / SQLAlchemy",
    classificationTag: "SQL Injection · CVSS 9.8",
    classificationTagAr: "حقن SQL · CVSS 9.8",
    timestampLabel: "2h ago",
    timestampLabelAr: "منذ ساعتين",
    isRead: false,
    reportId: "demo-report-1",
    actionTarget: "report",
    actionLabel: "View Security Report",
    actionLabelAr: "عرض التقرير الأمني",
  },
  {
    id: "demo-n2",
    category: "scan",
    eventType: "report_ready",
    title: "Comprehensive security scan completed · api.example.com",
    titleAr: "اكتمل الفحص الأمني الشامل · api.example.com",
    pillLabel: "Scan Completed · Info",
    pillLabelAr: "اكتمل الفحص · معلومات",
    description:
      "Auditor AISAWA finished automated inspection of 142 endpoints and code components in 3m 40s. 3 medium warnings identified with remediation guidance.",
    descriptionAr:
      "أتم المدقق فحص 142 مساراً ومكوناً برمجياً في 3 دقائق و40 ثانية، مع رصد 3 تنبيهات متوسطة وإرشادات المعالجة.",
    targetSummary: "https://api.example.com · 142 Endpoints Inspected",
    classificationTag: "Automated Audit · Report Preview",
    classificationTagAr: "تدقيق آلي · معاينة التقرير",
    timestampLabel: "5h ago",
    timestampLabelAr: "منذ 5 ساعات",
    isRead: false,
    reportId: "demo-report-1",
    actionTarget: "report",
    actionLabel: "View Scan Report",
    actionLabelAr: "عرض تقرير الفحص",
  },
  {
    id: "demo-n3",
    category: "resolved",
    eventType: "ai_completed",
    title: "Cross-Site Request Forgery (CSRF) confirmed patched & verified",
    titleAr: "تم التحقق من إصلاح ثغرة تزوير الطلبات CSRF",
    pillLabel: "Safe · Resolved",
    pillLabelAr: "آمن · تم الحل",
    description:
      "Automated regression testing verified anti-CSRF token verification and SameSite strict cookies across profile modification forms. Vulnerability marked as resolved.",
    descriptionAr:
      "أكد الاختبار التراجعي وجود رمز CSRF وخصائص SameSite الصارمة في نماذج تعديل الحساب، وتم إغلاق الثغرة.",
    targetSummary: "PUT /api/v1/user/profile · CSRF Defense Active",
    classificationTag: "Resolved Vulnerability · Safe",
    classificationTagAr: "ثغرة محلولة · آمن",
    timestampLabel: "1d ago",
    timestampLabelAr: "منذ يوم",
    isRead: true,
    reportId: "demo-report-1",
    actionTarget: "report",
    actionLabel: "View Audit Log",
    actionLabelAr: "عرض سجل التدقيق",
  },
  {
    id: "demo-n4",
    category: "critical",
    eventType: "audit_completed",
    title: "Stored XSS vulnerability detected in review comments",
    titleAr: "اكتشاف ثغرة XSS مخزنة في تعليقات المراجعة",
    pillLabel: "High Severity · XSS",
    pillLabelAr: "خطورة عالية · XSS",
    description:
      "Unescaped HTML rendering discovered in user review inputs. Malicious payloads could execute scripts in administrator browsers and compromise session cookies.",
    descriptionAr:
      "تم اكتشاف عرض HTML غير مرمز في حقول التعليقات، مما قد يسمح بتنفيذ شيفرة غير موثوقة في متصفح المشرف.",
    targetSummary: "GET /dashboard/comments · Stored XSS",
    classificationTag: "CWE-79 · CVSS 8.2",
    classificationTagAr: "CWE-79 · CVSS 8.2",
    timestampLabel: "2d ago",
    timestampLabelAr: "منذ يومين",
    isRead: false,
    reportId: "demo-report-1",
    actionTarget: "report",
    actionLabel: "View Security Report",
    actionLabelAr: "عرض التقرير الأمني",
  },
  {
    id: "demo-n5",
    category: "system",
    eventType: "system",
    title: "AI security engine ruleset updated · Maintenance note",
    titleAr: "تحديث قواعد محرك الأمان الذكي · ملاحظة صيانة",
    pillLabel: "Platform · Maintenance",
    pillLabelAr: "المنصة · صيانة",
    description:
      "OWASP Top 10 rule definitions and Python/JavaScript vulnerability heuristics updated to v2.4. Platform operations and scheduled scans remain active.",
    descriptionAr:
      "تم تحديث قواعد OWASP Top 10 ومحرك فحص بايثون وجافاسكربت إلى الإصدار 2.4 مع استمرار العمل بشكل طبيعي.",
    targetSummary: "AISAWA Engine v2.4 · Ruleset #4491",
    classificationTag: "System Maintenance · Routine",
    classificationTagAr: "صيانة النظام · روتيني",
    timestampLabel: "5d ago",
    timestampLabelAr: "منذ 5 أيام",
    isRead: true,
    actionTarget: "new-scan",
    actionLabel: "Run Scan with New Rules",
    actionLabelAr: "بدء فحص بالقواعد الجديدة",
  },
];

let activeCategory: "all" | NotificationCategory = "all";
let unreadOnly = false;
let searchQuery = "";
let listStatus: NotificationStatus = "ready";
let errorMessage = "";
let currentPage = 1;
let hasMorePages = false;
let serverUnreadOverride: number | null = null;
let dropdownOpen = false;
let pollTimer: ReturnType<typeof setInterval> | null = null;
let notificationsAdapter: NotificationsAdapter | null = null;
let notificationsStore: NotificationItem[] = LOCAL_DEMO_NOTIFICATIONS.map((item) => ({ ...item }));
let activeLoadController: AbortController | null = null;
let listenersBound = false;

function cloneDemoItems(): NotificationItem[] {
  return LOCAL_DEMO_NOTIFICATIONS.map((item) => ({ ...item }));
}

function getDotClass(category: NotificationCategory): string {
  if (category === "critical") return "dot-red";
  if (category === "resolved") return "dot-green";
  return "dot-blue";
}

function getPillClass(category: NotificationCategory): string {
  if (category === "critical") return "pill-red";
  if (category === "resolved") return "pill-green";
  return "pill-blue";
}

function pickLocalized(en: string, ar?: string): string {
  return getLang() === "ar" && ar ? ar : en;
}

export function setNotificationsAdapter(adapter: NotificationsAdapter | null): void {
  notificationsAdapter = adapter;
}

export function resetNotificationsDemoState(): void {
  activeCategory = "all";
  unreadOnly = false;
  searchQuery = "";
  listStatus = "ready";
  errorMessage = "";
  currentPage = 1;
  hasMorePages = false;
  serverUnreadOverride = null;
  dropdownOpen = false;
  notificationsStore = cloneDemoItems();
  stopNotificationsPolling();
}

export function getNotificationsSnapshot(): readonly NotificationItem[] {
  return notificationsStore.map((item) => ({ ...item }));
}

export function getUnreadNotificationsCount(): number {
  if (notificationsAdapter && integrationService.isFeatureApiReady("notifications") && serverUnreadOverride !== null) {
    return serverUnreadOverride;
  }
  return notificationsStore.filter((item) => !item.isRead).length;
}

export function filterNotifications(items: readonly NotificationItem[]): NotificationItem[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  return items.filter((item) => {
    const kindMatch = activeCategory === "all" || item.category === activeCategory;
    const unreadMatch = !unreadOnly || !item.isRead;
    const haystack = [
      item.title,
      item.titleAr ?? "",
      item.description,
      item.descriptionAr ?? "",
      item.targetSummary,
      item.classificationTag,
      item.classificationTagAr ?? "",
    ]
      .join(" ")
      .toLowerCase();
    const searchMatch = !normalizedQuery || haystack.includes(normalizedQuery);
    return kindMatch && unreadMatch && searchMatch;
  });
}

function navigateToNotificationTarget(item: NotificationItem): void {
  setBellDropdownOpen(false);
  if (item.actionTarget === "progress" || (item.auditId && !item.reportId)) {
    show("progress");
    return;
  }
  if (item.actionTarget === "new-scan") {
    show("new-scan");
    return;
  }
  if (item.reportId || item.actionTarget === "report") {
    show("report");
    return;
  }
  show("notifications");
}

function renderBellDropdown(): void {
  const listEl = byId("bell-dropdown-list");
  const emptyEl = byId("bell-dropdown-empty");
  const errorEl = byId("bell-dropdown-error");
  const markAllBtn = byId<HTMLButtonElement>("bell-mark-all-btn");

  const unreadCount = getUnreadNotificationsCount();
  if (markAllBtn) markAllBtn.disabled = unreadCount === 0;

  if (errorEl) {
    errorEl.hidden = listStatus !== "error";
    errorEl.textContent = errorMessage || t("note.errorSub");
  }

  if (!listEl) return;
  clearChildren(listEl);

  const latestFive = notificationsStore.slice(0, 5);
  if (emptyEl) emptyEl.hidden = latestFive.length > 0 || listStatus === "error";

  latestFive.forEach((item) => {
    const li = createEl("li", {
      className: item.isRead ? "bell-item is-read" : "bell-item is-unread",
    });

    const dot = createEl("span", {
      className: `note-dot ${getDotClass(item.category)}`,
      attrs: { "aria-hidden": "true" },
    });

    const contentBtn = createEl("button", {
      className: "bell-item-main",
      attrs: { type: "button" },
    });
    const titleEl = createEl("strong", {
      className: "bell-item-title",
      text: pickLocalized(item.title, item.titleAr),
    });
    const metaEl = createEl("span", {
      className: "bell-item-meta",
      text: `${pickLocalized(item.timestampLabel, item.timestampLabelAr)} · ${item.targetSummary}`,
    });
    contentBtn.append(titleEl, metaEl);
    contentBtn.addEventListener("click", () => {
      if (!item.isRead) {
        void toggleNotificationReadState(item.id, true);
      }
      navigateToNotificationTarget(item);
    });

    li.append(dot, contentBtn);

    if (!item.isRead) {
      const readBtn = createEl("button", {
        className: "tiny bell-item-mark",
        text: t("note.markSingle"),
        attrs: { type: "button" },
      });
      readBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        void toggleNotificationReadState(item.id, true);
      });
      li.appendChild(readBtn);
    }

    listEl.appendChild(li);
  });
}

function renderNotificationCards(): void {
  const stack = byId("note-boxes-stack");
  const loadingState = byId("note-loading-state");
  const errorState = byId("note-error-state");
  const errorMsgEl = byId("note-error-msg");
  const emptyState = byId("note-empty-state");
  const loadMoreWrap = byId("note-load-more-wrap");
  const loadMoreBtn = byId<HTMLButtonElement>("note-load-more");

  if (loadingState) loadingState.hidden = listStatus !== "loading";
  if (errorState) errorState.hidden = listStatus !== "error";
  if (errorMsgEl) errorMsgEl.textContent = errorMessage || t("note.errorSub");

  if (listStatus !== "ready") {
    if (stack) stack.hidden = true;
    if (emptyState) emptyState.hidden = true;
    if (loadMoreWrap) loadMoreWrap.hidden = true;
    return;
  }

  if (!stack) return;
  clearChildren(stack);

  const visibleItems = filterNotifications(notificationsStore);
  stack.hidden = visibleItems.length === 0;
  if (emptyState) emptyState.hidden = visibleItems.length > 0;

  visibleItems.forEach((item) => {
    const article = createEl("article", {
      className: item.isRead ? "panel note note-box read" : "panel note note-box",
      attrs: {
        "data-kind": item.category,
        "data-note-id": item.id,
      },
    });

    const header = createEl("div", { className: "note-box-header" });
    const titleCluster = createEl("div", { className: "note-title-cluster" });
    titleCluster.append(
      createEl("span", {
        className: `note-dot ${getDotClass(item.category)}`,
        attrs: { "aria-hidden": "true" },
      }),
      createEl("h3", {
        className: "note-title",
        text: pickLocalized(item.title, item.titleAr),
      })
    );

    const metaCluster = createEl("div", { className: "note-meta-cluster" });
    metaCluster.append(
      createEl("span", {
        className: `note-pill ${getPillClass(item.category)}`,
        text: pickLocalized(item.pillLabel, item.pillLabelAr),
      }),
      createEl("span", {
        className: "note-time-chip",
        text: pickLocalized(item.timestampLabel, item.timestampLabelAr),
      })
    );
    header.append(titleCluster, metaCluster);

    const desc = createEl("p", {
      className: "note-desc",
      text: pickLocalized(item.description, item.descriptionAr),
    });

    const contextBar = createEl("div", { className: "note-context-bar" });
    contextBar.append(
      createEl("span", { className: "note-context-item", text: item.targetSummary }),
      createEl("span", {
        className: "note-cve-tag",
        text: pickLocalized(item.classificationTag, item.classificationTagAr),
      })
    );

    const footer = createEl("div", { className: "note-box-footer" });
    const actions = createEl("div", { className: "note-actions" });

    const navBtn = createEl("button", {
      className: "note-action-btn primary",
      text: pickLocalized(item.actionLabel ?? t("col.report"), item.actionLabelAr),
      attrs: { type: "button" },
    });
    navBtn.addEventListener("click", () => {
      navigateToNotificationTarget(item);
    });

    const toggleBtn = createEl("button", {
      className: "note-action-btn secondary note-mark-single",
      text: item.isRead ? t("note.markUnread") : t("note.markSingle"),
      attrs: { type: "button" },
    });
    toggleBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      void toggleNotificationReadState(item.id, !item.isRead);
    });

    actions.append(navBtn, toggleBtn);

    const stateBadge = createEl("span", {
      className: item.isRead ? "note-state-badge is-read" : "note-state-badge unread",
      text: item.isRead ? t("note.readStatus") : t("note.unread"),
    });

    footer.append(actions, stateBadge);
    article.append(header, desc, contextBar, footer);
    stack.appendChild(article);
  });

  if (loadMoreWrap && loadMoreBtn) {
    loadMoreWrap.hidden = !hasMorePages;
    loadMoreBtn.disabled = !hasMorePages;
  }
}

export function setBellDropdownOpen(open: boolean): void {
  dropdownOpen = open;
  const dropdown = byId("bell-dropdown");
  const bellBtn = byId("bell-btn");
  if (dropdown) dropdown.hidden = !open;
  if (bellBtn) bellBtn.setAttribute("aria-expanded", open ? "true" : "false");

  if (open) {
    renderBellDropdown();
    if (notificationsAdapter && integrationService.isFeatureApiReady("notifications")) {
      void loadNotifications(1, false);
    }
  }
}

export function applyNotificationFilters(): void {
  renderNotificationCards();
  renderBellDropdown();
}

export function setNotificationsStatus(nextStatus: NotificationStatus, errText = ""): void {
  listStatus = nextStatus;
  errorMessage = errText;
  applyNotificationFilters();
}

export function updateNotificationStats(): void {
  const unreadCount = getUnreadNotificationsCount();
  const counterEl = byId("note-active-counter");

  if (counterEl) {
    if (unreadCount === 0) {
      counterEl.textContent = t("note.allRead");
      counterEl.classList.add("all-read");
    } else {
      counterEl.textContent = getLang() === "ar" ? `${unreadCount} نشطة` : `${unreadCount} Active`;
      counterEl.classList.remove("all-read");
    }
  }

  const bellBadge = byId("bell-count-badge");
  const bellDot = qs<HTMLElement>("#bell-btn .dot");

  if (bellBadge) {
    if (unreadCount > 0) {
      bellBadge.textContent = unreadCount > 99 ? "99+" : String(unreadCount);
      bellBadge.hidden = false;
    } else {
      bellBadge.textContent = "0";
      bellBadge.hidden = true;
    }
    if (bellDot) bellDot.style.display = "none";
  } else if (bellDot) {
    bellDot.style.display = unreadCount > 0 ? "block" : "none";
  }

  const markAllBtn = byId<HTMLButtonElement>("mark-read");
  if (markAllBtn) {
    markAllBtn.disabled = unreadCount === 0;
  }

  applyNotificationFilters();
}

export async function loadNotifications(page = 1, append = false): Promise<void> {
  if (!notificationsAdapter || !integrationService.isFeatureApiReady("notifications")) {
    listStatus = "ready";
    errorMessage = "";
    hasMorePages = false;
    updateNotificationStats();
    return;
  }

  activeLoadController?.abort();
  const controller = new AbortController();
  activeLoadController = controller;

  setNotificationsStatus("loading");

  try {
    const response = await notificationsAdapter.listNotifications({
      category: activeCategory,
      unreadOnly,
      search: searchQuery.trim() || undefined,
      page,
      limit: 20,
      signal: controller.signal,
    });
    if (controller.signal.aborted) return;

    const record = assertRecord(response, "notifications response");
    const rawItems = assertArray(record.items, "notifications items");
    rawItems.forEach((item) => {
      assertRecord(item, "notification item");
    });

    const typedItems = rawItems as NotificationItem[];
    currentPage = toNonNegativeInt(record.page, page);
    hasMorePages = toBooleanFlag(record.hasMore, false);
    serverUnreadOverride = toNonNegativeInt(record.unreadCount, 0);
    notificationsStore = append ? [...notificationsStore, ...typedItems] : typedItems;
    listStatus = "ready";
    errorMessage = "";
    updateNotificationStats();
  } catch (error) {
    if ((error as ApiClientError)?.isAborted) return;
    const key = mapApiErrorToI18nKey(error);
    setNotificationsStatus("error", t(key));
  }
}

export async function toggleNotificationReadState(id: string, nextRead: boolean): Promise<void> {
  const target = notificationsStore.find((item) => item.id === id);
  if (!target) return;

  if (notificationsAdapter && integrationService.isFeatureApiReady("notifications")) {
    try {
      await notificationsAdapter.markAsRead(id, nextRead);
      target.isRead = nextRead;
      if (serverUnreadOverride !== null) {
        serverUnreadOverride = Math.max(0, serverUnreadOverride + (nextRead ? -1 : 1));
      }
      updateNotificationStats();
    } catch (error) {
      setNotificationsStatus("error", t(mapApiErrorToI18nKey(error)));
    }
    return;
  }

  target.isRead = nextRead;
  updateNotificationStats();
}

export async function markAllNotificationsRead(): Promise<void> {
  if (notificationsAdapter && integrationService.isFeatureApiReady("notifications")) {
    try {
      await notificationsAdapter.markAllAsRead();
      notificationsStore.forEach((item) => {
        item.isRead = true;
      });
      serverUnreadOverride = 0;
      updateNotificationStats();
    } catch (error) {
      setNotificationsStatus("error", t(mapApiErrorToI18nKey(error)));
    }
    return;
  }

  notificationsStore.forEach((item) => {
    item.isRead = true;
  });
  updateNotificationStats();
}

export function startNotificationsPolling(): void {
  stopNotificationsPolling();
  const state = sessionService.getState();
  if (
    !state.isAuthenticated ||
    !notificationsAdapter ||
    !integrationService.isFeatureApiReady("notifications")
  ) {
    return;
  }
  pollTimer = setInterval(() => {
    void loadNotifications(1, false);
  }, NOTIFICATIONS_POLL_INTERVAL_MS);
}

export function stopNotificationsPolling(): void {
  if (pollTimer !== null) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

export function initNotificationsFeature(): void {
  byId("mark-read")?.addEventListener("click", () => {
    void markAllNotificationsRead();
  });

  byId("bell-mark-all-btn")?.addEventListener("click", () => {
    void markAllNotificationsRead();
  });

  byId("bell-refresh-btn")?.addEventListener("click", () => {
    void loadNotifications(1, false);
  });

  byId("bell-btn")?.addEventListener("click", (event) => {
    event.stopPropagation();
    setBellDropdownOpen(!dropdownOpen);
  });

  byId("bell-view-all-btn")?.addEventListener("click", () => {
    setBellDropdownOpen(false);
    show("notifications");
  });

  byId("note-load-more")?.addEventListener("click", () => {
    void loadNotifications(currentPage + 1, true);
  });

  qsa<HTMLButtonElement>("[data-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      activeCategory = (button.dataset.filter ?? "all") as "all" | NotificationCategory;
      qsa<HTMLButtonElement>("[data-filter]").forEach((item) => {
        item.classList.toggle("is-on", item === button);
      });
      if (notificationsAdapter && integrationService.isFeatureApiReady("notifications")) {
        void loadNotifications(1, false);
      } else {
        applyNotificationFilters();
      }
    });
  });

  const searchInput = byId<HTMLInputElement>("note-search");
  searchInput?.addEventListener("input", () => {
    searchQuery = searchInput.value;
    applyNotificationFilters();
  });

  const unreadBtn = byId<HTMLButtonElement>("note-unread-only");
  unreadBtn?.addEventListener("click", () => {
    unreadOnly = !unreadOnly;
    unreadBtn.classList.toggle("is-on", unreadOnly);
    unreadBtn.setAttribute("aria-pressed", unreadOnly ? "true" : "false");
    applyNotificationFilters();
  });

  byId("note-reset-filters")?.addEventListener("click", () => {
    activeCategory = "all";
    unreadOnly = false;
    searchQuery = "";

    if (searchInput) searchInput.value = "";
    if (unreadBtn) {
      unreadBtn.classList.remove("is-on");
      unreadBtn.setAttribute("aria-pressed", "false");
    }
    qsa<HTMLButtonElement>("[data-filter]").forEach((btn) => {
      btn.classList.toggle("is-on", btn.dataset.filter === "all");
    });

    applyNotificationFilters();
  });

  byId("note-error-retry")?.addEventListener("click", () => {
    if (notificationsAdapter && integrationService.isFeatureApiReady("notifications")) {
      void loadNotifications(1, false);
    } else {
      setNotificationsStatus("ready");
    }
  });

  if (!listenersBound) {
    listenersBound = true;
    document.addEventListener("click", (event) => {
      if (!dropdownOpen) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("#bell-wrap")) return;
      setBellDropdownOpen(false);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && dropdownOpen) {
        setBellDropdownOpen(false);
      }
    });

    sessionService.onSessionChange((state) => {
      if (state.isAuthenticated) {
        void loadNotifications(1, false);
        startNotificationsPolling();
      } else {
        stopNotificationsPolling();
        setBellDropdownOpen(false);
      }
    });

    sessionService.onSessionExpired(() => {
      stopNotificationsPolling();
      setBellDropdownOpen(false);
    });
  }

  updateNotificationStats();
}
