import type { SupportedLang } from "../core/config.ts";
import { byId, qsa, showToast } from "../core/dom-helpers.ts";
import { getLang, t } from "../core/i18n.ts";

export type FindingId = "sqli" | "xss" | "csrf" | "info";
export type FindingSeverity = "critical" | "high" | "medium" | "low";

interface LocalizedText {
  en: string;
  ar: string;
}

interface FindingDetail {
  id: FindingId;
  severity: FindingSeverity;
  titleKey: string;
  severityKey: string;
  subtitle: LocalizedText;
  wrongCode: string;
  stayBody: LocalizedText;
  guideBody: LocalizedText;
  fixedCode: string;
  sourceCite: LocalizedText;
}

const FINDINGS: Record<FindingId, FindingDetail> = {
  sqli: {
    id: "sqli",
    severity: "critical",
    titleKey: "find.sqli",
    severityKey: "sev.critical",
    subtitle: {
      en: "Python · login.py · the line the scanner marked",
      ar: "بايثون · login.py · السطر الذي علّمه الماسح",
    },
    wrongCode: `username = request.form["username"]
query = "SELECT id FROM users WHERE name = '" + username + "'"
cursor.execute(query)`,
    stayBody: {
      en: "It leaves a SQL injection opening. The database can be asked to do more than look up one account, so records can be read or changed by someone who does not own them.",
      ar: "تبقى ثغرة حقن SQL. يمكن أن يُطلب من قاعدة البيانات أكثر من البحث عن حساب واحد، فتُقرأ السجلات أو تُغيَّر من غير مالكها.",
    },
    guideBody: {
      en: "The current Python documentation keeps the statement fixed and passes the value beside it. The correct writing is:",
      ar: "توثيق بايثون الحالي يُبقي نص الأمر ثابتًا ويمرّر القيمة بجانبه. الكتابة الصحيحة هي:",
    },
    fixedCode: `username = request.form["username"]
query = "SELECT id FROM users WHERE name = ?"
cursor.execute(query, (username,))`,
    sourceCite: {
      en: "Source: Python language reference, current release.",
      ar: "المصدر: مرجع لغة بايثون، الإصدار الحالي.",
    },
  },
  xss: {
    id: "xss",
    severity: "high",
    titleKey: "find.xss",
    severityKey: "sev.high",
    subtitle: {
      en: "JavaScript · search.js · unescaped search term output",
      ar: "جافاسكربت · search.js · إخراج نص البحث دون ترميز",
    },
    wrongCode: `const q = new URLSearchParams(location.search).get("q") || "";
resultsBox.innerHTML = "<p>Results for: " + q + "</p>";`,
    stayBody: {
      en: "Any HTML or script markup inside the search query is parsed by the browser as executable code, exposing session tokens and user actions.",
      ar: "أي وسوم HTML أو نصوص برمجية داخل مربع البحث ينفذها المتصفح كشيفرة فعالة، مما يعرّض الجلسات وبيانات المستخدم للخطر.",
    },
    guideBody: {
      en: "Standard DOM guidance writes untrusted text via textContent so browsers always treat input strictly as plain text:",
      ar: "توصي مراجع DOM القياسية بكتابة مدخلات المستخدم عبر textContent حتى يعاملها المتصفح كنص صريح دائمًا:",
    },
    fixedCode: `const q = new URLSearchParams(location.search).get("q") || "";
const label = document.createElement("p");
label.textContent = \`Results for: \${q}\`;
resultsBox.replaceChildren(label);`,
    sourceCite: {
      en: "Source: OWASP XSS Prevention & DOM Web API reference.",
      ar: "المصدر: دليل OWASP للوقاية من XSS ومرجع DOM القياسي.",
    },
  },
  csrf: {
    id: "csrf",
    severity: "medium",
    titleKey: "find.csrf",
    severityKey: "sev.medium",
    subtitle: {
      en: "Python · profile.py · state-changing route missing token check",
      ar: "بايثون · profile.py · مسار تحديث يفتقر لرمز التحقق CSRF",
    },
    wrongCode: `@app.route("/profile/email", methods=["POST"])
def update_email():
    current_user.email = request.form["email"]
    db.session.commit()`,
    stayBody: {
      en: "A third-party page can submit a forged form in the background while the user is signed in, modifying account settings without explicit consent.",
      ar: "يمكن لصفحة خارجية إرسال نموذج مزوّر أثناء تسجيل دخول المستخدم وتغيير إعدادات الحساب دون علمه.",
    },
    guideBody: {
      en: "Protect state-changing routes with a per-session CSRF token check and SameSite cookie attributes:",
      ar: "احمِ المسارات التي تغيّر الحالة عبر التحقق من رمز CSRF الخاص بالجلسة وضبط خصائص SameSite للكوكيز:",
    },
    fixedCode: `@app.route("/profile/email", methods=["POST"])
@csrf.protect
def update_email():
    validate_csrf(request.form.get("csrf_token"))
    current_user.email = request.form["email"]
    db.session.commit()`,
    sourceCite: {
      en: "Source: OWASP Cross-Site Request Forgery Prevention Sheet.",
      ar: "المصدر: دليل OWASP للوقاية من تزوير الطلبات عبر المواقع CSRF.",
    },
  },
  info: {
    id: "info",
    severity: "low",
    titleKey: "find.info",
    severityKey: "sev.low",
    subtitle: {
      en: "Python · auth.py · detailed exception returned to client",
      ar: "بايثون · auth.py · إرجاع تفاصيل الخطأ البرمجي للمستخدم",
    },
    wrongCode: `except DatabaseError as err:
    return jsonify({"error": str(err), "trace": traceback.format_exc()}), 500`,
    stayBody: {
      en: "Internal table names, driver versions, and stack paths leak to callers, helping attackers map internal backend structure.",
      ar: "تتسرب أسماء الجداول ومسارات الخادم وتفاصيل المكتبات، مما يساعد المهاجمين على رسم خريطة البنية الداخلية.",
    },
    guideBody: {
      en: "Log technical details only on the server side and return a neutral error message to the browser:",
      ar: "سجّل التفاصيل التقنية داخل سجلات الخادم الآمنة فقط، وأرجِع رسالة عامة محايدة للمتصفح:",
    },
    fixedCode: `except DatabaseError:
    logger.exception("Authentication storage failure")
    return jsonify({"error": "Authentication unavailable"}), 500`,
    sourceCite: {
      en: "Source: OWASP Error Handling Cheat Sheet.",
      ar: "المصدر: دليل OWASP لمعالجة الأخطاء بأمان.",
    },
  },
};

let activeFindingId: FindingId = "sqli";
let activeSeverityFilter: "all" | FindingSeverity = "all";

function pickLocale(text: LocalizedText, lang: SupportedLang): string {
  return lang === "ar" ? text.ar : text.en;
}

export function getActiveFindingId(): FindingId {
  return activeFindingId;
}

export function renderVulnerabilityDetail(id: FindingId): void {
  const detail = FINDINGS[id] ?? FINDINGS.sqli;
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

  if (titleEl) titleEl.textContent = t(detail.titleKey);
  if (subEl) subEl.textContent = pickLocale(detail.subtitle, lang);
  if (sevBadge) {
    sevBadge.className = `badge ${detail.severity}`;
    sevBadge.textContent = t(detail.severityKey);
  }
  if (wrongCode) wrongCode.textContent = detail.wrongCode;
  if (stayBody) stayBody.textContent = pickLocale(detail.stayBody, lang);
  if (guideBody) guideBody.textContent = pickLocale(detail.guideBody, lang);
  if (fixedCode) fixedCode.textContent = detail.fixedCode;
  if (citeEl) citeEl.textContent = pickLocale(detail.sourceCite, lang);
}

function applyReportSeverityFilter(sev: "all" | FindingSeverity): void {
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
  renderVulnerabilityDetail(activeFindingId);
  applyReportSeverityFilter(activeSeverityFilter);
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

  document.addEventListener("click", (event) => {
    const target = event.target as HTMLElement | null;
    const trigger = target?.closest<HTMLElement>("[data-finding]");
    if (!trigger?.dataset.finding) return;
    const id = trigger.dataset.finding as FindingId;
    if (id in FINDINGS) {
      renderVulnerabilityDetail(id);
    }
  });

  byId("vuln-copy-fix")?.addEventListener("click", () => {
    void copySafeSnippet();
  });

  byId("report-print-btn")?.addEventListener("click", () => {
    showToast(t("report.printNotice"), 3800);
    if (typeof window.print === "function") {
      window.print();
    }
  });

  renderVulnerabilityDetail("sqli");
  applyReportSeverityFilter("all");
}
