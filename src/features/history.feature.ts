import { byId, clearChildren, createEl, qsa } from "../core/dom-helpers.ts";
import { t } from "../core/i18n.ts";
import {
  assertArray,
  assertRecord,
  toBooleanFlag,
  toNonNegativeInt,
} from "../core/transformers.ts";
import { mapApiErrorToI18nKey, type ApiClientError } from "../services/api-client.ts";
import type { HistoryAdapter, HistoryAuditRow, HistorySummaryResponse } from "../services/contracts.ts";
import { integrationService } from "../services/integration.service.ts";
import { sessionService } from "../services/session.service.ts";

export type HistoryStatusFilter = "all" | "running" | "completed" | "failed";
export type HistoryLoadState = "ready" | "loading" | "error";

export const LOCAL_DEMO_HISTORY: HistorySummaryResponse = {
  items: [
    {
      id: "h1",
      target: "api.example.com",
      date: "01/11/2026",
      type: "address",
      status: "running",
      findingsCount: 12,
      criticalCount: 1,
      auditId: "h1",
    },
    {
      id: "h2",
      target: "billing.py",
      date: "28/10/2026",
      type: "file",
      status: "completed",
      findingsCount: 8,
      criticalCount: 2,
      reportId: "demo-report-1",
    },
    {
      id: "h3",
      target: "checkout.js",
      date: "21/10/2026",
      type: "file",
      status: "completed",
      findingsCount: 4,
      criticalCount: 0,
      reportId: "demo-report-2",
    },
    {
      id: "h4",
      target: "legacy.example.com",
      date: "12/10/2026",
      type: "address",
      status: "failed",
      findingsCount: null,
      criticalCount: null,
    },
  ],
  page: 1,
  hasMore: false,
  totalScans: 1248,
  thisMonth: 36,
  completedCount: 31,
  failedCount: 2,
};

let historyAdapter: HistoryAdapter | null = null;
let currentStatusFilter: HistoryStatusFilter = "all";
let currentSearch = "";
let currentPage = 1;
let hasMore = false;
let loadState: HistoryLoadState = "ready";
let historyError = "";
let historyListenersBound = false;
let currentSummary: HistorySummaryResponse = {
  ...LOCAL_DEMO_HISTORY,
  items: LOCAL_DEMO_HISTORY.items.map((row) => ({ ...row })),
};

export function setHistoryAdapter(adapter: HistoryAdapter | null): void {
  historyAdapter = adapter;
}

export function resetHistoryState(): void {
  currentStatusFilter = "all";
  currentSearch = "";
  currentPage = 1;
  hasMore = false;
  loadState = "ready";
  historyError = "";
  currentSummary = {
    ...LOCAL_DEMO_HISTORY,
    items: LOCAL_DEMO_HISTORY.items.map((row) => ({ ...row })),
  };
}

export function filterHistoryRows(rows: readonly HistoryAuditRow[]): HistoryAuditRow[] {
  const query = currentSearch.trim().toLowerCase();
  return rows.filter((row) => {
    const statusOk = currentStatusFilter === "all" || row.status === currentStatusFilter;
    const textOk =
      !query ||
      row.target.toLowerCase().includes(query) ||
      row.date.toLowerCase().includes(query) ||
      row.status.toLowerCase().includes(query);
    return statusOk && textOk;
  });
}

function renderHistorySummary(): void {
  const totalEl = byId("hist-stat-total");
  const monthEl = byId("hist-stat-month");
  const completedEl = byId("hist-stat-completed");
  const failedEl = byId("hist-stat-failed");

  if (totalEl) totalEl.textContent = currentSummary.totalScans.toLocaleString("en-US");
  if (monthEl) monthEl.textContent = String(currentSummary.thisMonth);
  if (completedEl) completedEl.textContent = String(currentSummary.completedCount);
  if (failedEl) failedEl.textContent = String(currentSummary.failedCount);

  const loadingBox = byId("history-loading-state");
  const errorBox = byId("history-error-state");
  const errorMsg = byId("history-error-msg");
  const tableWrap = byId("history-table-wrap");
  const emptyEl = byId("history-empty");
  const loadMoreBtn = byId<HTMLButtonElement>("history-load-more");

  if (loadingBox) loadingBox.hidden = loadState !== "loading";
  if (errorBox) errorBox.hidden = loadState !== "error";
  if (errorMsg) errorMsg.textContent = historyError || t("ui.errorTitle");

  if (loadState !== "ready") {
    if (tableWrap) tableWrap.hidden = true;
    if (loadMoreBtn) loadMoreBtn.hidden = true;
    return;
  }

  if (tableWrap) tableWrap.hidden = false;

  const tbody = byId("history-table-body");
  if (!tbody) return;
  clearChildren(tbody);

  const visible = filterHistoryRows(currentSummary.items);
  if (emptyEl) emptyEl.hidden = visible.length > 0;

  visible.forEach((row) => {
    const tr = createEl("tr");
    tr.appendChild(createEl("td", { text: row.target }));
    tr.appendChild(createEl("td", { text: row.date }));
    tr.appendChild(createEl("td", { text: t(row.type === "address" ? "type.address" : "type.file") }));

    const statusTd = createEl("td");
    const badgeClass =
      row.status === "completed" ? "badge ok" : row.status === "failed" ? "badge fail" : "badge";
    statusTd.appendChild(createEl("span", { className: badgeClass, text: t(`st.${row.status}`) }));
    tr.appendChild(statusTd);

    tr.appendChild(createEl("td", { text: row.findingsCount !== null ? String(row.findingsCount) : "—" }));
    tr.appendChild(createEl("td", { text: row.criticalCount !== null ? String(row.criticalCount) : "—" }));

    const actionTd = createEl("td");
    if (row.status === "running") {
      actionTd.appendChild(
        createEl("button", {
          className: "tiny",
          text: t("hist.progress"),
          attrs: { type: "button", "data-go": "progress" },
        })
      );
    } else if (row.reportId || row.status === "completed") {
      actionTd.appendChild(
        createEl("button", {
          className: "tiny",
          text: t("col.report"),
          attrs: { type: "button", "data-go": "report" },
        })
      );
    }
    tr.appendChild(actionTd);
    tbody.appendChild(tr);
  });

  if (loadMoreBtn) {
    loadMoreBtn.hidden = !hasMore;
    loadMoreBtn.disabled = !hasMore;
  }
}

export async function loadHistory(page = 1, append = false): Promise<void> {
  if (!historyAdapter || !integrationService.isFeatureApiReady("history")) {
    loadState = "ready";
    historyError = "";
    hasMore = false;
    renderHistorySummary();
    return;
  }

  loadState = "loading";
  renderHistorySummary();

  try {
    const resp = await historyAdapter.listHistory({
      search: currentSearch.trim() || undefined,
      status: currentStatusFilter,
      page,
      limit: 20,
    });
    const rec = assertRecord(resp, "history response");
    const rawItems = assertArray(rec.items, "history items");
    rawItems.forEach((row) => {
      assertRecord(row, "history row");
    });

    const typedItems = rawItems as HistoryAuditRow[];
    currentPage = toNonNegativeInt(rec.page, page);
    hasMore = toBooleanFlag(rec.hasMore, false);
    const normalizedResp: HistorySummaryResponse = {
      items: append ? [...currentSummary.items, ...typedItems] : typedItems,
      page: currentPage,
      hasMore,
      totalScans: toNonNegativeInt(rec.totalScans, typedItems.length),
      thisMonth: toNonNegativeInt(rec.thisMonth, 0),
      completedCount: toNonNegativeInt(rec.completedCount, 0),
      failedCount: toNonNegativeInt(rec.failedCount, 0),
    };
    currentSummary = normalizedResp;
    loadState = "ready";
    historyError = "";
    renderHistorySummary();
  } catch (error) {
    if ((error as ApiClientError)?.isAborted) return;
    loadState = "error";
    historyError = t(mapApiErrorToI18nKey(error));
    renderHistorySummary();
  }
}

export function syncHistoryLocale(): void {
  renderHistorySummary();
}

export function initHistoryFeature(): void {
  qsa<HTMLButtonElement>("[data-hist-status]").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentStatusFilter = (btn.dataset.histStatus ?? "all") as HistoryStatusFilter;
      qsa<HTMLButtonElement>("[data-hist-status]").forEach((el) => {
        el.classList.toggle("is-on", el === btn);
      });
      if (historyAdapter && integrationService.isFeatureApiReady("history")) {
        void loadHistory(1, false);
      } else {
        renderHistorySummary();
      }
    });
  });

  const searchInput = byId<HTMLInputElement>("topbar-search");
  searchInput?.addEventListener("input", () => {
    currentSearch = searchInput.value;
    renderHistorySummary();
  });

  byId("history-load-more")?.addEventListener("click", () => {
    void loadHistory(currentPage + 1, true);
  });

  byId("history-error-retry")?.addEventListener("click", () => {
    void loadHistory(1, false);
  });

  if (!historyListenersBound) {
    historyListenersBound = true;
    sessionService.onSessionChange((state) => {
      if (state.isAuthenticated) {
        void loadHistory(1, false);
      }
    });
  }

  renderHistorySummary();
}
