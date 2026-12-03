import { byId, clearChildren, createEl, qs, qsa } from "../core/dom-helpers.ts";
import { getLang, t } from "../core/i18n.ts";
import { show } from "../core/router.ts";
import {
  assertRecord,
  calculateSeverityDistribution,
  toBooleanFlag,
  toNonNegativeInt,
  toSafeString,
} from "../core/transformers.ts";
import { mapApiErrorToI18nKey, type ApiClientError } from "../services/api-client.ts";
import type { DashboardAdapter, DashboardSummaryData } from "../services/contracts.ts";
import { integrationService } from "../services/integration.service.ts";
import { sessionService } from "../services/session.service.ts";

export type DashboardPreviewState = "ready" | "loading" | "empty" | "error";

export const LOCAL_DEMO_DASHBOARD: DashboardSummaryData = {
  isLocalDemo: true,
  totalScans: 124,
  completedScans: 118,
  openFindings: 42,
  criticalFindings: 3,
  severityCounts: {
    critical: 3,
    high: 12,
    medium: 15,
    low: 12,
  },
  activityPoints: [
    { dateLabel: "05 Oct", count: 6 },
    { dateLabel: "08 Oct", count: 11 },
    { dateLabel: "12 Oct", count: 9 },
    { dateLabel: "16 Oct", count: 16 },
    { dateLabel: "19 Oct", count: 14 },
    { dateLabel: "23 Oct", count: 21 },
    { dateLabel: "26 Oct", count: 18 },
    { dateLabel: "29 Oct", count: 24 },
    { dateLabel: "02 Nov", count: 22 },
  ],
  recentScans: [
    { id: "s1", target: "api.example.com", status: "running", date: "01/11/2026", auditId: "s1" },
    { id: "s2", target: "billing.py", status: "completed", date: "28/10/2026", reportId: "r2" },
    { id: "s3", target: "shop.example.com", status: "critical", date: "21/10/2026", reportId: "r3" },
    { id: "s4", target: "legacy.example.com", status: "failed", date: "12/10/2026" },
  ],
  recentReports: [
    { id: "r1", target: "api.example.com", summary: "3 critical · 28/10/2026", summaryAr: "3 حرجة · 28/10/2026", reportId: "r1" },
    { id: "r2", target: "checkout.js", summary: "1 high · 21/10/2026", summaryAr: "1 عالية · 21/10/2026", reportId: "r2" },
    { id: "r3", target: "SQL injection on login", summary: "Critical · details", summaryAr: "حرجة · التفاصيل", findingId: "sqli" },
  ],
};

let dashboardAdapter: DashboardAdapter | null = null;
let currentDashData: DashboardSummaryData = LOCAL_DEMO_DASHBOARD;
let currentDashState: DashboardPreviewState = "ready";
let dashErrorText = "";
let activeDashController: AbortController | null = null;
let dashListenersBound = false;

export function setDashboardAdapter(adapter: DashboardAdapter | null): void {
  dashboardAdapter = adapter;
}

export function resetDashboardState(): void {
  activeDashController?.abort();
  activeDashController = null;
  currentDashData = LOCAL_DEMO_DASHBOARD;
  currentDashState = "ready";
  dashErrorText = "";
}

export function transformDashboardSummary(raw: Partial<DashboardSummaryData> | unknown): DashboardSummaryData {
  const obj = assertRecord(raw, "dashboard summary");
  const rawCounts = obj.severityCounts && typeof obj.severityCounts === "object" ? (obj.severityCounts as Record<string, unknown>) : {};
  const counts = {
    critical: toNonNegativeInt(rawCounts.critical ?? obj.criticalFindings),
    high: toNonNegativeInt(rawCounts.high),
    medium: toNonNegativeInt(rawCounts.medium),
    low: toNonNegativeInt(rawCounts.low),
  };

  return {
    isLocalDemo: toBooleanFlag(obj.isLocalDemo, false),
    totalScans: toNonNegativeInt(obj.totalScans),
    completedScans: toNonNegativeInt(obj.completedScans),
    openFindings: toNonNegativeInt(obj.openFindings ?? counts.critical + counts.high + counts.medium + counts.low),
    criticalFindings: toNonNegativeInt(obj.criticalFindings ?? counts.critical),
    severityCounts: counts,
    activityPoints: Array.isArray(obj.activityPoints)
      ? obj.activityPoints.map((pt) => {
          const point = assertRecord(pt, "activity point");
          return {
            dateLabel: toSafeString(point.dateLabel),
            count: toNonNegativeInt(point.count),
          };
        })
      : [],
    recentScans: Array.isArray(obj.recentScans) ? (obj.recentScans as DashboardSummaryData["recentScans"]) : [],
    recentReports: Array.isArray(obj.recentReports) ? (obj.recentReports as DashboardSummaryData["recentReports"]) : [],
  };
}

function applyDashboardSearchFilter(rawQuery: string): void {
  const query = rawQuery.trim().toLowerCase();

  const activityRows = qsa<HTMLTableRowElement>("#dash-activity-body tr");
  let visibleActivity = 0;
  activityRows.forEach((row) => {
    const match = !query || (row.textContent ?? "").toLowerCase().includes(query);
    row.hidden = !match;
    if (match) visibleActivity += 1;
  });
  const activityEmpty = byId("dash-activity-empty");
  if (activityEmpty) activityEmpty.hidden = visibleActivity > 0;

  const reportItems = qsa<HTMLLIElement>("#dash-reports-list li");
  let visibleReports = 0;
  reportItems.forEach((item) => {
    const match = !query || (item.textContent ?? "").toLowerCase().includes(query);
    item.hidden = !match;
    if (match) visibleReports += 1;
  });
  const reportsEmpty = byId("dash-reports-empty");
  if (reportsEmpty) reportsEmpty.hidden = visibleReports > 0;
}

export function renderDashboardData(data: DashboardSummaryData): void {
  currentDashData = data;
  const dist = calculateSeverityDistribution(data.severityCounts);

  const statScans = byId("dash-stat-scans");
  const statCompleted = byId("dash-stat-completed");
  const statOpen = byId("dash-stat-open");
  const statCritical = byId("dash-stat-critical");

  if (statScans) statScans.textContent = String(data.totalScans);
  if (statCompleted) statCompleted.textContent = String(data.completedScans);
  if (statOpen) statOpen.textContent = String(data.openFindings);
  if (statCritical) statCritical.textContent = String(data.criticalFindings);

  const donutCount = byId("dash-donut-count");
  if (donutCount) donutCount.textContent = String(dist.total);

  const donutEl = byId<HTMLElement>("dash-donut");
  if (donutEl) {
    donutEl.style.setProperty("--a", dist.conicStops.a);
    donutEl.style.setProperty("--b", dist.conicStops.b);
    donutEl.style.setProperty("--c", dist.conicStops.c);
  }

  const levels = ["critical", "high", "medium", "low"] as const;
  levels.forEach((lvl) => {
    const row = qs<HTMLElement>(`#dash-sev-legend .sev-row.${lvl}`);
    if (!row) return;
    const fill = row.querySelector<HTMLElement>(".sev-fill");
    const countEl = row.querySelector<HTMLElement>(".sev-count");
    const pctEl = row.querySelector<HTMLElement>(".sev-pct");
    if (fill) fill.style.width = `${dist.percentages[lvl]}%`;
    if (countEl) countEl.textContent = String(data.severityCounts[lvl]);
    if (pctEl) pctEl.textContent = `${dist.percentages[lvl]}%`;
  });

  const activityBody = byId("dash-activity-body");
  if (activityBody) {
    clearChildren(activityBody);
    data.recentScans.forEach((scan) => {
      const tr = createEl("tr");
      const canOpen = scan.status !== "failed";
      if (canOpen) {
        tr.className = "clickable";
        tr.setAttribute("tabindex", "0");
        tr.dataset.go = scan.status === "running" ? "progress" : "report";
      }

      tr.appendChild(createEl("td", { text: scan.target }));

      const statusTd = createEl("td");
      const badgeClass =
        scan.status === "completed"
          ? "badge ok"
          : scan.status === "critical"
            ? "badge critical"
            : scan.status === "failed"
              ? "badge fail"
              : "badge";
      statusTd.appendChild(createEl("span", { className: badgeClass, text: t(`st.${scan.status}`) }));
      tr.appendChild(statusTd);

      tr.appendChild(createEl("td", { text: scan.date }));
      tr.appendChild(
        createEl("td", {
          text: scan.status === "running" ? t("col.view") : scan.status === "failed" ? "" : t("col.report"),
        })
      );

      activityBody.appendChild(tr);
    });
  }

  const reportsList = byId("dash-reports-list");
  if (reportsList) {
    clearChildren(reportsList);
    const lang = getLang();
    data.recentReports.forEach((rep) => {
      const li = createEl("li");
      const btn = createEl("button", {
        attrs: {
          type: "button",
          "data-go": rep.findingId ? "vulnerability" : "report",
          ...(rep.findingId ? { "data-finding": rep.findingId } : {}),
        },
      });
      const titleText = rep.findingId === "sqli" ? t("find.sqli") : rep.target;
      btn.appendChild(document.createTextNode(titleText));
      btn.appendChild(
        createEl("small", {
          text: lang === "ar" && rep.summaryAr ? rep.summaryAr : rep.summary,
        })
      );
      li.appendChild(btn);
      reportsList.appendChild(li);
    });
  }
}

export function setDashboardState(nextState: DashboardPreviewState, errText = ""): void {
  currentDashState = nextState;
  dashErrorText = errText;

  qsa<HTMLButtonElement>("[data-dash-state]").forEach((btn) => {
    btn.classList.toggle("is-on", btn.dataset.dashState === nextState);
  });

  const content = byId("dash-content");
  const stateBox = byId("dash-state-box");
  const spinner = byId("dash-state-spinner");
  const titleEl = byId("dash-state-title");
  const descEl = byId("dash-state-desc");
  const actionBtn = byId<HTMLButtonElement>("dash-state-action");

  if (!content || !stateBox || !titleEl || !descEl || !actionBtn || !spinner) return;

  if (nextState === "ready") {
    content.hidden = false;
    stateBox.hidden = true;
    stateBox.classList.remove("is-loading", "is-empty", "is-error");
    return;
  }

  content.hidden = true;
  stateBox.hidden = false;
  stateBox.classList.remove("is-loading", "is-empty", "is-error");
  stateBox.classList.add(`is-${nextState}`);

  if (nextState === "loading") {
    spinner.hidden = false;
    titleEl.textContent = t("ui.loading");
    descEl.textContent = t("demo.dashHint");
    actionBtn.hidden = true;
  } else if (nextState === "empty") {
    spinner.hidden = true;
    titleEl.textContent = t("ui.emptyTitle");
    descEl.textContent = t("ui.emptySub");
    actionBtn.textContent = t("ui.resetFilters");
    actionBtn.hidden = false;
  } else {
    spinner.hidden = true;
    titleEl.textContent = t("ui.errorTitle");
    descEl.textContent = dashErrorText || t("demo.dashHint");
    actionBtn.textContent = t("ui.retry");
    actionBtn.hidden = false;
  }
}

export async function loadDashboard(search = ""): Promise<void> {
  if (!dashboardAdapter || !integrationService.isFeatureApiReady("dashboard")) {
    renderDashboardData(LOCAL_DEMO_DASHBOARD);
    setDashboardState("ready");
    if (search) applyDashboardSearchFilter(search);
    return;
  }

  activeDashController?.abort();
  const controller = new AbortController();
  activeDashController = controller;

  setDashboardState("loading");

  try {
    const raw = await dashboardAdapter.getDashboardSummary({
      search: search || undefined,
      signal: controller.signal,
    });
    if (controller.signal.aborted) return;

    const normalized = transformDashboardSummary(raw);
    renderDashboardData(normalized);

    if (
      normalized.totalScans === 0 &&
      normalized.recentScans.length === 0 &&
      normalized.recentReports.length === 0
    ) {
      setDashboardState("empty");
      return;
    }

    setDashboardState("ready");
  } catch (error) {
    if ((error as ApiClientError)?.isAborted) return;
    setDashboardState("error", t(mapApiErrorToI18nKey(error)));
  }
}

export function syncDashboardLocale(): void {
  renderDashboardData(currentDashData);
  setDashboardState(currentDashState, dashErrorText);
}

export function initDashboardFeature(): void {
  qsa<HTMLButtonElement>("[data-dash-state]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const state = btn.dataset.dashState as DashboardPreviewState | undefined;
      if (state) setDashboardState(state);
    });
  });

  byId("dash-state-action")?.addEventListener("click", () => {
    const search = byId<HTMLInputElement>("topbar-search");
    if (search && search.value) {
      search.value = "";
      applyDashboardSearchFilter("");
    }
    if (dashboardAdapter && integrationService.isFeatureApiReady("dashboard")) {
      void loadDashboard();
    } else {
      setDashboardState("ready");
    }
  });

  const searchInput = byId<HTMLInputElement>("topbar-search");
  searchInput?.addEventListener("input", () => {
    applyDashboardSearchFilter(searchInput.value);
  });

  const tooltip = byId("dash-chart-tooltip");
  const chartStage = tooltip?.closest<HTMLElement>(".chart-stage");
  const chartCircles = qsa<SVGCircleElement>(".chart-pts circle");

  function showChartTooltip(circle: SVGCircleElement): void {
    if (!tooltip || !chartStage) return;
    const date = circle.dataset.date ?? "";
    const scans = circle.dataset.scans ?? "0";
    const unit = getLang() === "ar" ? "فحص" : "scans";
    tooltip.textContent = `${date} · ${scans} ${unit}`;
    tooltip.hidden = false;

    const cx = Number(circle.getAttribute("cx") ?? "280");
    const cy = Number(circle.getAttribute("cy") ?? "90");
    const leftPct = Math.min(88, Math.max(12, (cx / 560) * 100));
    const topPct = Math.max(8, (cy / 180) * 100 - 14);
    tooltip.style.left = `${leftPct}%`;
    tooltip.style.top = `${topPct}%`;
  }

  function hideChartTooltip(): void {
    if (tooltip) tooltip.hidden = true;
  }

  chartCircles.forEach((circle) => {
    circle.addEventListener("mouseenter", () => showChartTooltip(circle));
    circle.addEventListener("focus", () => showChartTooltip(circle));
    circle.addEventListener("mouseleave", hideChartTooltip);
    circle.addEventListener("blur", hideChartTooltip);
  });

  if (!dashListenersBound) {
    dashListenersBound = true;
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const target = event.target as HTMLElement | null;
      if (!target) return;
      const clickable = target.closest<HTMLElement>("tr.clickable[data-go], .auth-logo-cluster[data-go]");
      if (!clickable?.dataset.go) return;
      event.preventDefault();
      clickable.click();
      show(clickable.dataset.go);
    });

    sessionService.onSessionChange((state) => {
      if (state.isAuthenticated) {
        void loadDashboard();
      }
    });
  }

  renderDashboardData(LOCAL_DEMO_DASHBOARD);
  setDashboardState("ready");
}
