import { beforeEach, describe, expect, it, vi } from "vitest";
import { setLang } from "../../src/core/i18n.ts";
import {
  initDashboardFeature,
  renderDashboardData,
  transformDashboardSummary,
} from "../../src/features/dashboard.feature.ts";
import {
  applyReportSeverityFilter,
  downloadReportPdf,
  initReportFeature,
  renderReportSummary,
  renderVulnerabilityDetail,
  resetReportState,
  setReportsAdapter,
} from "../../src/features/report.feature.ts";
import type { AuditReportSummary, ReportsAdapter } from "../../src/services/contracts.ts";
import { integrationService } from "../../src/services/integration.service.ts";

function buildDashboardDom(): void {
  document.body.innerHTML = `
    <input id="topbar-search" type="search" />
    <div id="dash-state-box" hidden>
      <div id="dash-state-spinner" hidden></div>
      <h2 id="dash-state-title"></h2>
      <p id="dash-state-desc"></p>
      <button id="dash-state-action" hidden></button>
    </div>
    <div id="dash-content">
      <strong id="dash-stat-scans">0</strong>
      <strong id="dash-stat-completed">0</strong>
      <strong id="dash-stat-open">0</strong>
      <strong id="dash-stat-critical">0</strong>
      <div id="dash-donut"><span id="dash-donut-count">0</span></div>
      <ul id="dash-sev-legend">
        <li class="sev-row critical"><div class="sev-fill"></div><strong class="sev-count">0</strong><span class="sev-pct">0%</span></li>
        <li class="sev-row high"><div class="sev-fill"></div><strong class="sev-count">0</strong><span class="sev-pct">0%</span></li>
        <li class="sev-row medium"><div class="sev-fill"></div><strong class="sev-count">0</strong><span class="sev-pct">0%</span></li>
        <li class="sev-row low"><div class="sev-fill"></div><strong class="sev-count">0</strong><span class="sev-pct">0%</span></li>
      </ul>
      <table><tbody id="dash-activity-body"></tbody></table>
      <p id="dash-activity-empty" hidden></p>
      <ul id="dash-reports-list"></ul>
      <p id="dash-reports-empty" hidden></p>
    </div>
  `;
}

function buildReportDom(): void {
  document.body.innerHTML = `
    <div id="auth-toast" hidden><span id="auth-toast-msg"></span></div>
    <div id="report-print-target"></div>
    <p id="report-meta-subtitle"></p>
    <button id="report-pdf-btn" type="button">Download PDF</button>
    <button id="report-print-btn" type="button">Print</button>
    <div id="report-error-box" hidden></div>
    <strong id="report-stat-findings">0</strong>
    <strong id="report-stat-critical">0</strong>
    <strong id="report-stat-categories">0</strong>
    <strong id="report-stat-score">0</strong>
    <div id="report-donut"><span id="report-donut-total">0</span></div>
    <span id="report-sev-critical">0</span>
    <span id="report-sev-high">0</span>
    <span id="report-sev-medium">0</span>
    <span id="report-sev-low">0</span>
    <div id="report-mini-bars"></div>
    <button data-report-sev="all" type="button">All</button>
    <button data-report-sev="critical" type="button">Critical</button>
    <table><tbody id="report-findings-body"></tbody></table>
    <div id="report-empty-state" hidden></div>
    <button id="report-reset-filter" type="button">Reset</button>
    <h1 id="vuln-title"></h1>
    <p id="vuln-subtitle"></p>
    <span id="vuln-sev-badge"></span>
    <pre id="vuln-wrong-code"></pre>
    <p id="vuln-stay-body"></p>
    <p id="vuln-guide-body"></p>
    <pre id="vuln-fixed-code"></pre>
    <p id="vuln-source-cite"></p>
    <button id="vuln-copy-fix" type="button">Copy</button>
    <div id="vuln-ai-interpretation" hidden><p id="vuln-ai-body"></p></div>
  `;
}

describe("Dashboard Transformation & Rendering", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    setLang("en");
    buildDashboardDom();
    initDashboardFeature();
  });

  it("transforms defensive numeric values and renders severity percentages cleanly", () => {
    const transformed = transformDashboardSummary({
      isLocalDemo: false,
      totalScans: 10,
      completedScans: 8,
      severityCounts: { critical: 2, high: 4, medium: 2, low: 2 },
    });

    expect(transformed.openFindings).toBe(10);
    expect(transformed.criticalFindings).toBe(2);

    renderDashboardData(transformed);
    expect(document.getElementById("dash-stat-scans")!.textContent).toBe("10");
    expect(document.getElementById("dash-donut-count")!.textContent).toBe("10");
    expect(document.querySelector(".sev-row.high .sev-pct")!.textContent).toBe("40%");
  });
});

describe("Report Rendering, Filtering & PDF Download", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    setLang("en");
    setReportsAdapter(null);
    resetReportState();
    buildReportDom();
    initReportFeature();
  });

  it("renders empty reports, single-finding reports, and separates AI interpretation from original finding", () => {
    const emptyReport: AuditReportSummary = {
      id: "r-empty",
      target: "clean.example.com",
      completedDate: "01/12/2026",
      findingsCount: 0,
      categoriesCount: 0,
      score: 100,
      severityCounts: { critical: 0, high: 0, medium: 0, low: 0 },
      categoryCounts: [],
      findings: [],
      isLocalDemo: false,
    };

    renderReportSummary(emptyReport);
    expect(document.querySelectorAll("#report-findings-body tr").length).toBe(0);
    expect(document.getElementById("report-empty-state")!.hidden).toBe(false);

    const singleReport: AuditReportSummary = {
      ...emptyReport,
      id: "r-one",
      findingsCount: 1,
      categoriesCount: 1,
      score: 75,
      severityCounts: { critical: 0, high: 1, medium: 0, low: 0 },
      findings: [
        {
          id: "f-one",
          title: "Unescaped attribute",
          category: "XSS",
          severity: "high",
          subtitle: "app.js:12",
          wrongCode: "el.innerHTML = val;",
          impactBody: "Allows script injection",
          guidanceBody: "Use textContent",
          fixedCode: "el.textContent = val;",
          sourceCitation: "OWASP",
          aiInterpretation: "Context note from AI",
        },
      ],
    };

    renderReportSummary(singleReport);
    expect(document.querySelectorAll("#report-findings-body tr").length).toBe(1);
    renderVulnerabilityDetail("f-one");
    expect(document.getElementById("vuln-title")!.textContent).toBe("Unescaped attribute");
    expect(document.getElementById("vuln-ai-interpretation")!.hidden).toBe(false);
    expect(document.getElementById("vuln-ai-body")!.textContent).toBe("Context note from AI");

    applyReportSeverityFilter("critical");
    expect(document.getElementById("report-empty-state")!.hidden).toBe(false);
    applyReportSeverityFilter("all");
    expect(document.getElementById("report-empty-state")!.hidden).toBe(true);
  });

  it("handles server PDF download validation and rejects invalid/empty blobs", async () => {
    expect(await downloadReportPdf("demo-report-1")).toBe(false);
    expect(document.getElementById("report-error-box")!.hidden).toBe(false);

    vi.spyOn(integrationService, "isFeatureApiReady").mockReturnValue(true);
    const createUrlSpy = vi.fn(() => "blob:pdf-url");
    const revokeUrlSpy = vi.fn();
    URL.createObjectURL = createUrlSpy;
    URL.revokeObjectURL = revokeUrlSpy;

    const adapter: ReportsAdapter = {
      getReport: vi.fn(),
      downloadReportPdf: vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          blob: new Blob([], { type: "application/pdf" }),
          filename: "empty.pdf",
          contentType: "application/pdf",
          headers: new Headers(),
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          blob: new Blob(["%PDF-1.4 sample"], { type: "application/pdf" }),
          filename: "audit-report-42.pdf",
          contentType: "application/pdf",
          headers: new Headers(),
        }),
    };
    setReportsAdapter(adapter);

    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    // Rejects 0-byte PDF blob
    expect(await downloadReportPdf("42")).toBe(false);
    expect(document.getElementById("report-error-box")!.hidden).toBe(false);
    expect(anchorClickSpy).not.toHaveBeenCalled();

    // Accepts valid PDF blob and preserves filename
    expect(await downloadReportPdf("42")).toBe(true);
    expect(createUrlSpy).toHaveBeenCalledTimes(1);
    expect(anchorClickSpy).toHaveBeenCalledTimes(1);
    expect(revokeUrlSpy).toHaveBeenCalledWith("blob:pdf-url");
  });
});
