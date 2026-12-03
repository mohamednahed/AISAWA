import type { SupportedLang } from "../core/config.ts";
import { byId, clearChildren, createEl, qsa, showToast } from "../core/dom-helpers.ts";
import { getLang, t } from "../core/i18n.ts";
import {
  assertArray,
  assertRecord,
  calculateSeverityDistribution,
  toSafeString,
  type NormalizedSeverity,
} from "../core/transformers.ts";
import { mapApiErrorToI18nKey, type ApiClientError } from "../services/api-client.ts";
import type {
  AuditFindingRecord,
  AuditReportSummary,
  ReportsAdapter,
} from "../services/contracts.ts";
import { integrationService } from "../services/integration.service.ts";

export type FindingId = string;
export type FindingSeverity = NormalizedSeverity;

export const LOCAL_DEMO_FINDINGS: readonly AuditFindingRecord[] = [
  {
    id: "sqli",
    title: "SQL injection on login",
    titleAr: "حقن SQL في تسجيل الدخول",
    category: "SQLi",
    severity: "critical",
    subtitle: "Python · login.py · the line the scanner marked",
    subtitleAr: "بايثون · login.py · السطر الذي علّمه الماسح",
    wrongCode: `username = request.form["username"]
query = "SELECT id FROM users WHERE name = '" + username + "'"
cursor.execute(query)`,
    impactBody:
      "It leaves a SQL injection opening. The database can be asked to do more than look up one account, so records can be read or changed by someone who does not own them.",
    impactBodyAr:
      "تبقى ثغرة حقن SQL. يمكن أن يُطلب من قاعدة البيانات أكثر من البحث عن حساب واحد، فتُقرأ السجلات أو تُغيَّر من غير مالكها.",
    guidanceBody:
      "The current Python documentation keeps the statement fixed and passes the value beside it. The correct writing is:",
    guidanceBodyAr:
      "توثيق بايثون الحالي يُبقي نص الأمر ثابتًا ويمرّر القيمة بجانبه. الكتابة الصحيحة هي:",
    fixedCode: `username = request.form["username"]
query = "SELECT id FROM users WHERE name = ?"
cursor.execute(query, (username,))`,
    sourceCitation: "Source: Python language reference, current release.",
    sourceCitationAr: "المصدر: مرجع لغة بايثون، الإصدار الحالي.",
    aiInterpretation: null,
  },
  {
    id: "xss",
    title: "Script reflected in search",
    titleAr: "نص منعكس في البحث",
    category: "XSS",
    severity: "high",
    subtitle: "JavaScript · search.js · unescaped search term output",
    subtitleAr: "جافاسكربت · search.js · إخراج نص البحث دون ترميز",
    wrongCode: `const q = new URLSearchParams(location.search).get("q") || "";
resultsBox.innerHTML = "<p>Results for: " + q + "</p>";`,
    impactBody:
      "Any HTML or script markup inside the search query is parsed by the browser as executable code, exposing session tokens and user actions.",
    impactBodyAr:
      "أي وسوم HTML أو نصوص برمجية داخل مربع البحث ينفذها المتصفح كشيفرة فعالة، مما يعرّض الجلسات وبيانات المستخدم للخطر.",
    guidanceBody:
      "Standard DOM guidance writes untrusted text via textContent so browsers always treat input strictly as plain text:",
    guidanceBodyAr:
      "توصي مراجع DOM القياسية بكتابة مدخلات المستخدم عبر textContent حتى يعاملها المتصفح كنص صريح دائمًا:",
    fixedCode: `const q = new URLSearchParams(location.search).get("q") || "";
const label = document.createElement("p");
label.textContent = \`Results for: \${q}\`;
resultsBox.replaceChildren(label);`,
    sourceCitation: "Source: OWASP XSS Prevention & DOM Web API reference.",
    sourceCitationAr: "المصدر: دليل OWASP للوقاية من XSS ومرجع DOM القياسي.",
    aiInterpretation: null,
  },
  {
    id: "csrf",
    title: "State-changing request without a check",
    titleAr: "طلب يغيّر الحالة دون تحقق",
    category: "CSRF",
    severity: "medium",
    subtitle: "Python · profile.py · state-changing route missing token check",
    subtitleAr: "بايثون · profile.py · مسار تحديث يفتقر لرمز التحقق CSRF",
    wrongCode: `@app.route("/profile/email", methods=["POST"])
def update_email():
    current_user.email = request.form["email"]
    db.session.commit()`,
    impactBody:
      "A third-party page can submit a forged form in the background while the user is signed in, modifying account settings without explicit consent.",
    impactBodyAr:
      "يمكن لصفحة خارجية إرسال نموذج مزوّر أثناء تسجيل دخول المستخدم وتغيير إعدادات الحساب دون علمه.",
    guidanceBody:
      "Protect state-changing routes with a per-session CSRF token check and SameSite cookie attributes:",
    guidanceBodyAr:
      "احمِ المسارات التي تغيّر الحالة عبر التحقق من رمز CSRF الخاص بالجلسة وضبط خصائص SameSite للكوكيز:",
    fixedCode: `@app.route("/profile/email", methods=["POST"])
@csrf.protect
def update_email():
    validate_csrf(request.form.get("csrf_token"))
    current_user.email = request.form["email"]
    db.session.commit()`,
    sourceCitation: "Source: OWASP Cross-Site Request Forgery Prevention Sheet.",
    sourceCitationAr: "المصدر: دليل OWASP للوقاية من تزوير الطلبات عبر المواقع CSRF.",
    aiInterpretation: null,
  },
  {
    id: "info",
    title: "Verbose error on the login form",
    titleAr: "خطأ مفصّل في نموذج الدخول",
    category: "Info",
    severity: "low",
    subtitle: "Python · auth.py · detailed exception returned to client",
    subtitleAr: "بايثون · auth.py · إرجاع تفاصيل الخطأ البرمجي للمستخدم",
    wrongCode: `except DatabaseError as err:
    return jsonify({"error": str(err), "trace": traceback.format_exc()}), 500`,
    impactBody:
      "Internal table names, driver versions, and stack paths leak to callers, helping attackers map internal backend structure.",
    impactBodyAr:
      "تتسرب أسماء الجداول ومسارات الخادم وتفاصيل المكتبات، مما يساعد المهاجمين على رسم خريطة البنية الداخلية.",
    guidanceBody:
      "Log technical details only on the server side and return a neutral error message to the browser:",
    guidanceBodyAr:
      "سجّل التفاصيل التقنية داخل سجلات الخادم الآمنة فقط، وأرجِع رسالة عامة محايدة للمتصفح:",
    fixedCode: `except DatabaseError:
    logger.exception("Authentication storage failure")
    return jsonify({"error": "Authentication unavailable"}), 500`,
    sourceCitation: "Source: OWASP Error Handling Cheat Sheet.",
    sourceCitationAr: "المصدر: دليل OWASP لمعالجة الأخطاء بأمان.",
    aiInterpretation: null,
  },
];

export const LOCAL_DEMO_REPORT: AuditReportSummary = {
  id: "demo-report-1",
  target: "api.example.com",
  completedDate: "28/10/2026",
  findingsCount: 24,
  categoriesCount: 4,
  score: 42,
  severityCounts: {
    critical: 3,
    high: 6,
    medium: 9,
    low: 6,
  },
  categoryCounts: [
    { name: "SQLi", count: 8, percentWidth: 80 },
    { name: "XSS", count: 6, percentWidth: 55 },
    { name: "CSRF", count: 3, percentWidth: 30 },
  ],
  findings: [...LOCAL_DEMO_FINDINGS],
  isLocalDemo: true,
};

let reportsAdapter: ReportsAdapter | null = null;
let currentReport: AuditReportSummary = LOCAL_DEMO_REPORT;
let activeFindingId: FindingId = "sqli";
let activeSeverityFilter: "all" | FindingSeverity = "all";
let isPdfDownloading = false;
let reportListenersBound = false;

export function setReportsAdapter(adapter: ReportsAdapter | null): void {
  reportsAdapter = adapter;
}

export function resetReportState(): void {
  currentReport = LOCAL_DEMO_REPORT;
  activeFindingId = "sqli";
  activeSeverityFilter = "all";
  isPdfDownloading = false;
}

function pickLocalized(en: string, ar: string | undefined, lang: SupportedLang): string {
  return lang === "ar" && ar ? ar : en;
}

export function getActiveFindingId(): FindingId {
  return activeFindingId;
}

export function getCurrentReport(): AuditReportSummary {
  return currentReport;
}

export function renderVulnerabilityDetail(id: FindingId): void {
  const detail =
    currentReport.findings.find((item) => item.id === id) ??
    LOCAL_DEMO_FINDINGS.find((item) => item.id === id) ??
    currentReport.findings[0] ??
    LOCAL_DEMO_FINDINGS[0];

  if (!detail) return;
  activeFindingId = detail.id;
  const lang = getLang();

  const titleEl = byId("vuln-title");
  const subEl = byId("vuln-subtitle");
  const sevBadge = byId("vuln-sev-badge");
  const wrongCode = byId("vuln-wrong-code");
  const stayBody = byId("vuln-stay-body");
  const guideBody = byId("vuln-guide-body");
  const fixedCode = byId("vuln-fixed-code");
  const citeEl = byId("vuln-source-cite");
  const aiBox = byId("vuln-ai-interpretation");
  const aiBody = byId("vuln-ai-body");

  if (titleEl) titleEl.textContent = pickLocalized(detail.title, detail.titleAr, lang);
  if (subEl) subEl.textContent = pickLocalized(detail.subtitle, detail.subtitleAr, lang);
  if (sevBadge) {
    sevBadge.className = `badge ${detail.severity}`;
    sevBadge.textContent = t(`sev.${detail.severity}`);
  }
  if (wrongCode) wrongCode.textContent = detail.wrongCode;
  if (stayBody) stayBody.textContent = pickLocalized(detail.impactBody, detail.impactBodyAr, lang);
  if (guideBody) guideBody.textContent = pickLocalized(detail.guidanceBody, detail.guidanceBodyAr, lang);
  if (fixedCode) fixedCode.textContent = detail.fixedCode;
  if (citeEl) citeEl.textContent = pickLocalized(detail.sourceCitation, detail.sourceCitationAr, lang);

  if (aiBox && aiBody) {
    const aiText = detail.aiInterpretation?.trim() ?? "";
    aiBox.hidden = !aiText;
    aiBody.textContent = aiText;
  }
}

export function applyReportSeverityFilter(sev: "all" | FindingSeverity): void {
  activeSeverityFilter = sev;

  qsa<HTMLButtonElement>("[data-report-sev]").forEach((btn) => {
    btn.classList.toggle("is-on", btn.dataset.reportSev === sev);
  });

  const rows = qsa<HTMLTableRowElement>("#report-findings-body tr");
  let visibleCount = 0;
  rows.forEach((row) => {
    const match = sev === "all" || row.dataset.severity === sev;
    row.hidden = !match;
    if (match) visibleCount += 1;
  });

  const emptyState = byId("report-empty-state");
  if (emptyState) emptyState.hidden = visibleCount > 0;
}

export function renderReportSummary(report: AuditReportSummary): void {
  currentReport = report;
  const lang = getLang();

  const metaEl = byId("report-meta-subtitle");
  const printMetaTarget = byId("report-print-target");
  if (metaEl) metaEl.textContent = `${report.target} · ${report.completedDate}`;
  if (printMetaTarget) printMetaTarget.textContent = `${report.target} · ${report.completedDate}`;

  const findingsEl = byId("report-stat-findings");
  const criticalEl = byId("report-stat-critical");
  const catsEl = byId("report-stat-categories");
  const scoreEl = byId("report-stat-score");

  if (findingsEl) findingsEl.textContent = String(report.findingsCount);
  if (criticalEl) criticalEl.textContent = String(report.severityCounts.critical);
  if (catsEl) catsEl.textContent = String(report.categoriesCount);
  if (scoreEl) scoreEl.textContent = String(report.score);

  const dist = calculateSeverityDistribution(report.severityCounts);
  const donutEl = byId<HTMLElement>("report-donut");
  const donutTotal = byId("report-donut-total");
  if (donutTotal) donutTotal.textContent = String(dist.total);
  if (donutEl) {
    donutEl.style.setProperty("--a", dist.conicStops.a);
    donutEl.style.setProperty("--b", dist.conicStops.b);
    donutEl.style.setProperty("--c", dist.conicStops.c);
  }

  const levels = ["critical", "high", "medium", "low"] as const;
  levels.forEach((lvl) => {
    const countSpan = byId(`report-sev-${lvl}`);
    if (countSpan) countSpan.textContent = String(report.severityCounts[lvl]);
  });

  const miniBarsEl = byId("report-mini-bars");
  if (miniBarsEl) {
    clearChildren(miniBarsEl);
    report.categoryCounts.forEach((cat) => {
      const row = createEl("div");
      row.appendChild(createEl("span", { text: cat.name }));
      const track = createEl("div", { className: "track" });
      const fill = createEl("span");
      fill.style.width = `${Math.max(0, Math.min(100, cat.percentWidth))}%`;
      track.appendChild(fill);
      row.appendChild(track);
      row.appendChild(createEl("span", { text: String(cat.count) }));
      miniBarsEl.appendChild(row);
    });
  }

  const tbody = byId("report-findings-body");
  if (tbody) {
    clearChildren(tbody);
    report.findings.forEach((finding) => {
      const tr = createEl("tr", {
        className: "clickable",
        attrs: {
          "data-go": "vulnerability",
          "data-finding": finding.id,
          "data-severity": finding.severity,
          tabindex: "0",
        },
      });
      tr.appendChild(createEl("td", { text: pickLocalized(finding.title, finding.titleAr, lang) }));
      tr.appendChild(createEl("td", { text: finding.category }));

      const sevTd = createEl("td");
      sevTd.appendChild(
        createEl("span", {
          className: `badge ${finding.severity}`,
          text: t(`sev.${finding.severity}`),
        })
      );
      tr.appendChild(sevTd);
      tr.appendChild(createEl("td", { text: t("col.details") }));

      tbody.appendChild(tr);
    });
  }

  applyReportSeverityFilter(activeSeverityFilter);
}

function setReportError(message = ""): void {
  const errBox = byId("report-error-box");
  if (!errBox) return;
  if (!message) {
    errBox.hidden = true;
    errBox.textContent = "";
    return;
  }
  errBox.textContent = message;
  errBox.hidden = false;
}

export async function loadReport(reportId: string): Promise<void> {
  if (!reportsAdapter || !integrationService.isFeatureApiReady("reports")) {
    setReportError("");
    renderReportSummary(LOCAL_DEMO_REPORT);
    return;
  }

  setReportError("");
  try {
    const data = await reportsAdapter.getReport(reportId);
    const rec = assertRecord(data, "audit report");
    const findings = assertArray(rec.findings, "report findings");
    findings.forEach((item) => {
      const f = assertRecord(item, "finding record");
      if (!toSafeString(f.id).trim()) {
        throw assertRecord(null, "finding id");
      }
    });
    renderReportSummary(data);
    if (data.findings.length > 0) {
      renderVulnerabilityDetail(data.findings[0].id);
    }
  } catch (error) {
    if ((error as ApiClientError)?.isAborted) return;
    setReportError(t(mapApiErrorToI18nKey(error)));
  }
}

export async function downloadReportPdf(reportId = currentReport.id): Promise<boolean> {
  if (isPdfDownloading) return false;
  setReportError("");

  if (
    !reportsAdapter ||
    !reportsAdapter.downloadReportPdf ||
    !integrationService.isFeatureApiReady("reports")
  ) {
    setReportError(t("report.pdfUnavailable"));
    showToast(t("report.pdfUnavailable"), 3800);
    return false;
  }

  isPdfDownloading = true;
  const pdfBtn = byId<HTMLButtonElement>("report-pdf-btn");
  if (pdfBtn) pdfBtn.disabled = true;

  try {
    const result = await reportsAdapter.downloadReportPdf(reportId);
    const validType =
      result.contentType.includes("pdf") || result.contentType.includes("octet-stream");

    if (!result.ok || !(result.blob instanceof Blob) || result.blob.size === 0 || !validType) {
      setReportError(t("report.pdfError"));
      return false;
    }

    const filename = result.filename || `aisawa-report-${reportId}.pdf`;
    const objectUrl = URL.createObjectURL(result.blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(objectUrl);
    return true;
  } catch (error) {
    if (!(error as ApiClientError)?.isAborted) {
      setReportError(t("report.pdfError"));
    }
    return false;
  } finally {
    isPdfDownloading = false;
    if (pdfBtn) pdfBtn.disabled = false;
  }
}

async function copySafeSnippet(): Promise<void> {
  const codeText = byId("vuln-fixed-code")?.textContent ?? "";
  const copyBtn = byId<HTMLButtonElement>("vuln-copy-fix");
  if (!codeText) return;

  let copied = false;
  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    try {
      await navigator.clipboard.writeText(codeText);
      copied = true;
    } catch {
      copied = false;
    }
  }

  if (!copied) {
    const helper = document.createElement("textarea");
    helper.value = codeText;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.opacity = "0";
    document.body.appendChild(helper);
    helper.select();
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }
    document.body.removeChild(helper);
  }

  if (copyBtn) {
    copyBtn.textContent = t("vuln.copied");
    setTimeout(() => {
      copyBtn.textContent = t("vuln.copyFix");
    }, 1800);
  }
  showToast(t("vuln.copied"));
}

export function syncReportLocale(): void {
  renderReportSummary(currentReport);
  renderVulnerabilityDetail(activeFindingId);
}

export function initReportFeature(): void {
  qsa<HTMLButtonElement>("[data-report-sev]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sev = (btn.dataset.reportSev ?? "all") as "all" | FindingSeverity;
      applyReportSeverityFilter(sev);
    });
  });

  byId("report-reset-filter")?.addEventListener("click", () => {
    applyReportSeverityFilter("all");
  });

  if (!reportListenersBound) {
    reportListenersBound = true;
    document.addEventListener("click", (event) => {
      const target = event.target as HTMLElement | null;
      const trigger = target?.closest<HTMLElement>("[data-finding]");
      if (!trigger?.dataset.finding) return;
      renderVulnerabilityDetail(trigger.dataset.finding);
    });
  }

  byId("vuln-copy-fix")?.addEventListener("click", () => {
    void copySafeSnippet();
  });

  byId("report-pdf-btn")?.addEventListener("click", () => {
    void downloadReportPdf(currentReport.id);
  });

  byId("report-print-btn")?.addEventListener("click", () => {
    showToast(t("report.printNotice"), 3800);
    if (typeof window.print === "function") {
      window.print();
    }
  });

  renderReportSummary(LOCAL_DEMO_REPORT);
  renderVulnerabilityDetail("sqli");
  applyReportSeverityFilter("all");
}
