import { byId, qs, qsa } from "../core/dom-helpers.ts";
import { getLang, t } from "../core/i18n.ts";

export type NotificationStatus = "ready" | "loading" | "error";

let activeCategory = "all";
let unreadOnly = false;
let searchQuery = "";
let listStatus: NotificationStatus = "ready";

function syncSingleNotificationCard(note: HTMLElement): void {
  const isRead = note.classList.contains("read");
  const badge = note.querySelector<HTMLElement>(".note-state-badge");
  if (badge) {
    badge.className = isRead ? "note-state-badge is-read" : "note-state-badge unread";
    badge.textContent = isRead ? t("note.readStatus") : t("note.unread");
  }

  const singleBtnLabel = note.querySelector<HTMLElement>(".note-mark-single span");
  if (singleBtnLabel) {
    singleBtnLabel.textContent = isRead ? t("note.markUnread") : t("note.markSingle");
  }
}

export function applyNotificationFilters(): void {
  const stack = byId("note-boxes-stack");
  const loadingState = byId("note-loading-state");
  const errorState = byId("note-error-state");
  const emptyState = byId("note-empty-state");

  if (loadingState) loadingState.hidden = listStatus !== "loading";
  if (errorState) errorState.hidden = listStatus !== "error";

  if (listStatus !== "ready") {
    if (stack) stack.hidden = true;
    if (emptyState) emptyState.hidden = true;
    return;
  }

  if (stack) stack.hidden = false;
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const notes = qsa<HTMLElement>(".note");
  let visibleCount = 0;

  notes.forEach((note) => {
    const kindMatch = activeCategory === "all" || note.dataset.kind === activeCategory;
    const unreadMatch = !unreadOnly || !note.classList.contains("read");
    const searchMatch =
      !normalizedQuery || (note.textContent ?? "").toLowerCase().includes(normalizedQuery);

    const isVisible = kindMatch && unreadMatch && searchMatch;
    note.hidden = !isVisible;
    if (isVisible) visibleCount += 1;
  });

  if (emptyState) emptyState.hidden = visibleCount > 0;
}

export function setNotificationsStatus(nextStatus: NotificationStatus): void {
  listStatus = nextStatus;
  applyNotificationFilters();
}

export function updateNotificationStats(): void {
  const notes = qsa<HTMLElement>(".note");
  notes.forEach(syncSingleNotificationCard);

  const unreadCount = qsa(".note:not(.read)").length;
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
  const bellDot = qs<HTMLElement>(".icon-btn[data-go='notifications'] .dot");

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

export function initNotificationsFeature(): void {
  byId("mark-read")?.addEventListener("click", () => {
    qsa<HTMLElement>(".note").forEach((note) => {
      note.classList.add("read");
    });
    updateNotificationStats();
  });

  qsa<HTMLButtonElement>(".note-mark-single").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      const note = button.closest<HTMLElement>(".note");
      if (!note) return;
      note.classList.toggle("read");
      updateNotificationStats();
    });
  });

  qsa<HTMLButtonElement>("[data-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      activeCategory = button.dataset.filter ?? "all";
      qsa<HTMLButtonElement>("[data-filter]").forEach((item) => {
        item.classList.toggle("is-on", item === button);
      });
      applyNotificationFilters();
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
    setNotificationsStatus("ready");
  });

  updateNotificationStats();
}
