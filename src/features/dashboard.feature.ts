import { byId, qsa } from "../core/dom-helpers.ts";
import { getLang, t } from "../core/i18n.ts";
import { show } from "../core/router.ts";

export type DashboardPreviewState = "ready" | "loading" | "empty" | "error";

export interface LocalDemoDashboardSummary {
  readonly isLocalDemo: true;
  readonly totalScans: number;
  readonly completedScans: number;
  readonly openFindings: number;
  readonly criticalFindings: number;
}

export const LOCAL_DEMO_DASHBOARD: LocalDemoDashboardSummary = {
  isLocalDemo: true,
  totalScans: 124,
  completedScans: 118,
  openFindings: 42,
  criticalFindings: 3,
};

let currentDashState: DashboardPreviewState = "ready";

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

  const historyRows = qsa<HTMLTableRowElement>("#history-table-body tr");
  let visibleHistory = 0;
  historyRows.forEach((row) => {
    const match = !query || (row.textContent ?? "").toLowerCase().includes(query);
    row.hidden = !match;
    if (match) visibleHistory += 1;
  });
  const historyEmpty = byId("history-empty");
  if (historyEmpty) historyEmpty.hidden = visibleHistory > 0;
}

export function setDashboardState(nextState: DashboardPreviewState): void {
  currentDashState = nextState;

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
    descEl.textContent = t("demo.dashHint");
    actionBtn.textContent = t("ui.retry");
    actionBtn.hidden = false;
  }
}

export function syncDashboardLocale(): void {
  setDashboardState(currentDashState);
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
    setDashboardState("ready");
  });

  const searchInput = byId<HTMLInputElement>("topbar-search");
  searchInput?.addEventListener("input", () => {
    applyDashboardSearchFilter(searchInput.value);
  });

  // Chart point tooltip interaction (hover + keyboard focus)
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

  // Keyboard activation for clickable table rows and logo clusters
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

  setDashboardState("ready");
}
