import { beforeEach, describe, expect, it, vi } from "vitest";
import { setLang } from "../../src/core/i18n.ts";
import * as router from "../../src/core/router.ts";
import {
  initNotificationsFeature,
  loadNotifications,
  markAllNotificationsRead,
  NOTIFICATIONS_POLL_INTERVAL_MS,
  resetNotificationsDemoState,
  setBellDropdownOpen,
  setNotificationsAdapter,
  startNotificationsPolling,
  stopNotificationsPolling,
  toggleNotificationReadState,
} from "../../src/features/notifications.feature.ts";
import type { NotificationItem, NotificationsAdapter } from "../../src/services/contracts.ts";
import { integrationService } from "../../src/services/integration.service.ts";
import { sessionService } from "../../src/services/session.service.ts";

function buildNotificationsDom(): void {
  document.body.innerHTML = `
    <div class="bell-wrap" id="bell-wrap">
      <button id="bell-btn" type="button" aria-expanded="false">
        <span class="dot"></span>
        <span class="bell-count" id="bell-count-badge" hidden>0</span>
      </button>
      <div id="bell-dropdown" hidden>
        <button id="bell-refresh-btn" type="button">Refresh</button>
        <button id="bell-mark-all-btn" type="button">Mark all</button>
        <div id="bell-dropdown-error" hidden></div>
        <ul id="bell-dropdown-list"></ul>
        <p id="bell-dropdown-empty" hidden></p>
        <button id="bell-view-all-btn" type="button">View all</button>
      </div>
    </div>
    <span id="note-active-counter"></span>
    <button id="mark-read" type="button">Mark all as read</button>
    <button class="chip is-on" data-filter="all" type="button">All</button>
    <button class="chip" data-filter="critical" type="button">Critical</button>
    <button class="chip" data-filter="system" type="button">System</button>
    <input id="note-search" type="search" />
    <button id="note-unread-only" type="button" aria-pressed="false">Unread only</button>
    <button id="note-reset-filters" type="button">Reset</button>
    <div id="note-loading-state" hidden></div>
    <div id="note-error-state" hidden>
      <p id="note-error-msg"></p>
      <button id="note-error-retry" type="button">Retry</button>
    </div>
    <div id="note-empty-state" hidden></div>
    <div id="note-boxes-stack"></div>
    <div id="note-load-more-wrap" hidden>
      <button id="note-load-more" type="button">Load more</button>
    </div>
  `;
}

function makeItem(id: string, overrides: Partial<NotificationItem> = {}): NotificationItem {
  return {
    id,
    category: "critical",
    eventType: "audit_completed",
    title: `Notification ${id}`,
    pillLabel: "Critical",
    description: `Description for ${id}`,
    targetSummary: "api.example.com",
    classificationTag: "SQLi",
    timestampLabel: "1m ago",
    isRead: false,
    reportId: `rep-${id}`,
    actionTarget: "report",
    actionLabel: "View Report",
    ...overrides,
  };
}

describe("Notifications Feature", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    localStorage.clear();
    setLang("en");
    sessionService.clearSession();
    setNotificationsAdapter(null);
    resetNotificationsDemoState();
    buildNotificationsDom();
    initNotificationsFeature();
  });

  it("renders unread count, hides badge when zero, and limits bell dropdown to latest 5 items", async () => {
    const badge = document.getElementById("bell-count-badge")!;
    expect(badge.hidden).toBe(false);
    expect(badge.textContent).toBe("3");

    setBellDropdownOpen(true);
    expect(document.querySelectorAll("#bell-dropdown-list .bell-item").length).toBe(5);

    await markAllNotificationsRead();
    expect(badge.hidden).toBe(true);
    expect(document.getElementById("note-active-counter")!.textContent).toBe("All Caught Up");
  });

  it("supports single mark-as-read toggle and updates counter", async () => {
    const badge = document.getElementById("bell-count-badge")!;
    expect(badge.textContent).toBe("3");

    await toggleNotificationReadState("demo-n1", true);
    expect(badge.textContent).toBe("2");

    await toggleNotificationReadState("demo-n1", false);
    expect(badge.textContent).toBe("3");
  });

  it("filters notifications by type, unread-only, and search keyword", () => {
    const unreadBtn = document.getElementById("note-unread-only")!;
    unreadBtn.click();
    expect(document.querySelectorAll("#note-boxes-stack .note").length).toBe(3);

    const search = document.getElementById("note-search") as HTMLInputElement;
    search.value = "XSS";
    search.dispatchEvent(new Event("input"));
    expect(document.querySelectorAll("#note-boxes-stack .note").length).toBe(1);

    document.querySelector<HTMLButtonElement>("[data-filter='system']")!.click();
    expect(document.getElementById("note-empty-state")!.hidden).toBe(false);
  });

  it("navigates to associated report when notification action is clicked", () => {
    const showSpy = vi.spyOn(router, "show").mockImplementation(() => {});
    const primaryBtn = document.querySelector<HTMLButtonElement>(".note-action-btn.primary")!;
    primaryBtn.click();
    expect(showSpy).toHaveBeenCalledWith("report");
  });

  it("loads notifications via adapter, refreshes on dropdown open, supports load-more pagination, surfaces errors without fallback, and stops 30s polling on logout", async () => {
    vi.spyOn(integrationService, "isFeatureApiReady").mockReturnValue(true);

    const items = [makeItem("1"), makeItem("2"), makeItem("3"), makeItem("4"), makeItem("5"), makeItem("6")];
    const pageOneResp = { items: items.slice(0, 5), unreadCount: 6, page: 1, hasMore: true };
    const adapter: NotificationsAdapter = {
      listNotifications: vi
        .fn()
        .mockResolvedValueOnce(pageOneResp) // initial load
        .mockResolvedValueOnce(pageOneResp) // refresh on bell dropdown open
        .mockResolvedValueOnce({ items: items.slice(5), unreadCount: 6, page: 2, hasMore: false }) // load more
        .mockRejectedValueOnce(new Error("boom")), // 30s poll failure
      markAsRead: vi.fn().mockResolvedValue(undefined),
      markAllAsRead: vi.fn().mockResolvedValue(undefined),
    };

    setNotificationsAdapter(adapter);
    await loadNotifications(1, false);

    expect(document.getElementById("bell-count-badge")!.textContent).toBe("6");
    expect(document.getElementById("note-load-more-wrap")!.hidden).toBe(false);

    // Opening dropdown refreshes notifications automatically and shows top 5
    setBellDropdownOpen(true);
    await vi.waitFor(() => {
      expect(adapter.listNotifications).toHaveBeenCalledTimes(2);
    });
    expect(document.querySelectorAll("#bell-dropdown-list .bell-item").length).toBe(5);

    // Load more appends page 2
    document.getElementById("note-load-more")!.click();
    await vi.waitFor(() => {
      expect(document.querySelectorAll("#note-boxes-stack .note").length).toBe(6);
    });

    vi.useFakeTimers();
    sessionService.setAuthenticatedSession({ id: "u1", name: "Sanad", email: "s@example.com" });
    startNotificationsPolling();
    await vi.advanceTimersByTimeAsync(NOTIFICATIONS_POLL_INTERVAL_MS);
    expect(document.getElementById("note-error-state")!.hidden).toBe(false);

    const callCountBeforeLogout = (adapter.listNotifications as ReturnType<typeof vi.fn>).mock.calls.length;
    sessionService.clearSession();
    await vi.advanceTimersByTimeAsync(NOTIFICATIONS_POLL_INTERVAL_MS * 2);
    expect((adapter.listNotifications as ReturnType<typeof vi.fn>).mock.calls.length).toBe(callCountBeforeLogout);
    stopNotificationsPolling();
  });
});
