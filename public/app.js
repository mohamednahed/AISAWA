// جزء من واجهة سند محمد (البند 8 في التقرير): التنقل واللغتان
const APP = new Set(["dashboard", "new-scan", "progress", "report", "vulnerability", "chat", "history", "notifications", "settings"]);
const TITLES = {
  dashboard: "nav.dashboard",
  "new-scan": "nav.newScan",
  progress: "prog.title",
  report: "report.title",
  vulnerability: "find.sqli",
  chat: "chat.title",
  history: "nav.history",
  notifications: "nav.notifications",
  settings: "nav.settings",
};
const NAV = { vulnerability: "report", progress: "new-scan" };

const STR = {
  en: {
    "meta.title": "AISAWA",
    "brand.sub": "Auditor",
    "nav.features": "Features",
    "nav.method": "Method",
    "nav.arch": "Architecture",
    "nav.about": "About",
    "nav.login": "Log in",
    "nav.signup": "Sign up",
    "nav.dashboard": "Dashboard",
    "nav.newScan": "New scan",
    "nav.reports": "Reports",
    "nav.history": "History",
    "nav.assistant": "Assistant",
    "nav.notifications": "Notifications",
    "nav.settings": "Settings",
    "nav.welcome": "Back to welcome",
    "hero.kicker": "University of Palestine",
    "hero.tagline": "Static Code Security Intelligence",
    "hero.title": "Security findings, written so a developer can act.",
    "hero.lede": "The auditor reads Python and JavaScript the account owner supplies, then explains the result and a safer shape for the code.",
    "hero.primary": "Start a scan",
    "hero.secondary": "View the workspace",
    "hero.m1": "Static & Zero-Penetration",
    "hero.m2": "Dual Language Engine",
    "hero.m3": "SQLi · XSS · CSRF",
    "arch.title": "Engineered for Developer Velocity",
    "arch.sub": "Built according to the graduation project guidelines at the University of Palestine. Designed with zero telemetry, zero unconsented network probes, and full static code security validation.",
    "preview.bar": "Security report · api.example.com",
    "cap.title": "What the workspace holds",
    "cap.sub": "Four parts of the same audit, from the file to the report.",
    "cap.1.t": "Scan",
    "cap.1.d": "An address, a project file, or a pasted fragment.",
    "cap.2.t": "Explain",
    "cap.2.d": "A short note on what the finding is and why it matters.",
    "cap.3.t": "Correct",
    "cap.3.d": "The current shape beside a safer one.",
    "cap.4.t": "Report",
    "cap.4.d": "Severity, category, and a record you can reopen.",
    "method.title": "How a scan is shown",
    "method.sub": "Static review only. Live penetration testing is outside this project.",
    "step.1.t": "Collect",
    "step.1.d": "The owner submits code they are allowed to review.",
    "step.2.t": "Read",
    "step.2.d": "SQL injection, XSS, and CSRF are named in plain language.",
    "step.3.t": "Rank",
    "step.3.d": "The report puts the serious items first.",
    "cta.title": "Open a sample audit.",
    "cta.body": "The numbers on the next screens are fixed, so you can judge the layout.",
    "cta.btn": "Enter",
    "foot.left": "AISAWA · University of Palestine",
    "foot.right": "Layout preview",
    "foot.teamLabel": "Graduation Project Team",
    "foot.member1": "Mohamed Nahed Allouh",
    "foot.member2": "Hatem Husam Abo Isshac",
    "foot.member3": "Sanad Mohammed Shath",
    "auth.loginTitle": "Welcome back",
    "auth.loginHint": "Sign in to the workspace.",
    "auth.email": "Email",
    "auth.emailPh": "name@university.edu",
    "auth.password": "Password",
    "auth.passPh": "Password",
    "auth.show": "Show",
    "auth.hide": "Hide",
    "auth.submit": "Continue",
    "auth.new": "New here?",
    "auth.create": "Create an account",
    "auth.signupTitle": "Create an account",
    "auth.signupHint": "It opens the same workspace.",
    "auth.name": "Full name",
    "auth.namePh": "Your name",
    "auth.signupSubmit": "Create account",
    "auth.have": "Already registered?",
    "search.ph": "Search reports",
    "search.aria": "Search reports",
    "bell.aria": "Notifications",
    "profile.aria": "Profile",
    "dash.sub": "Scans, open findings, and the latest reports.",
    "stat.scans": "Security scans",
    "stat.completed": "Completed",
    "stat.open": "Open findings",
    "stat.critical": "Critical",
    "chart.title": "Scanning activity",
    "sev.title": "Severity",
    "sev.critical": "Critical",
    "sev.high": "High",
    "sev.medium": "Medium",
    "sev.low": "Low",
    "activity.title": "Recent activity",
    "col.target": "Target",
    "col.status": "Status",
    "col.date": "Date",
    "col.when": "When",
    "col.type": "Type",
    "col.view": "View",
    "col.report": "Report",
    "col.finding": "Finding",
    "col.category": "Category",
    "col.severity": "Severity",
    "col.details": "Details",
    "st.running": "Running",
    "st.completed": "Completed",
    "st.critical": "Critical",
    "st.failed": "Failed",
    "st.progress": "In progress",
    "reports.title": "Recent reports",
    "rep.1": "3 critical · 28/10/2026",
    "rep.2": "1 high · 21/10/2026",
    "rep.3": "Critical · details",
    "scan.sub": "Provide an address, project files, or a code snippet.",
    "scan.url": "Website address",
    "scan.urlLabel": "Authorized address",
    "scan.files": "Project files",
    "scan.drop": "Drop Python or JavaScript files",
    "scan.fileHint": "or choose them from this computer",
    "scan.paste": "Paste a snippet",
    "scan.source": "Source",
    "scan.pastePh": "Paste a source fragment here",
    "scan.own": "This target belongs to the account owner.",
    "scan.start": "Start scan",
    "prog.title": "Scan progress",
    "prog.stages": "Stages",
    "stage.1": "Input validation",
    "stage.2": "Target preparation",
    "stage.3": "Security scanning",
    "stage.4": "Vulnerability detection",
    "stage.5": "Result processing",
    "stage.6": "Explanation",
    "stage.7": "Report",
    "prog.overall": "Overall",
    "prog.elapsed": "Elapsed",
    "prog.marked": "Marked",
    "log.title": "Event log",
    "log.1": "Scan accepted for api.example.com",
    "log.2": "Files queued for static review",
    "log.3": "A passage was marked for explanation",
    "log.4": "Explanation is waiting",
    "log.5": "Report is not ready",
    "prog.reportBtn": "Show the report",
    "report.title": "Security report",
    "report.pdf": "Download PDF",
    "report.findings": "Findings",
    "report.categories": "Categories",
    "report.score": "Score",
    "report.sev": "Severity",
    "report.cats": "Categories",
    "report.insightTitle": "Note",
    "report.insight": "Each finding shows the wrong code, the correct writing from the language reference and its latest update, and the opening that remains if the code stays.",
    "report.open": "Open finding",
    "report.table": "Prioritized findings",
    "find.sqli": "SQL injection on login",
    "find.xss": "Script reflected in search",
    "find.csrf": "State-changing request without a check",
    "find.info": "Verbose error on the login form",
    "vuln.back": "Back to report",
    "vuln.sub": "Python · login.py · the line the scanner marked",
    "vuln.wrongTitle": "The code that is wrong",
    "vuln.stayTitle": "If this code stays",
    "vuln.stayBody": "It leaves a SQL injection opening. The database can be asked to do more than look up one account, so records can be read or changed by someone who does not own them.",
    "vuln.guideTitle": "According to the language reference and the latest update",
    "vuln.guideBody": "The current Python documentation keeps the statement fixed and passes the value beside it. The correct writing is:",
    "vuln.source": "Source: Python language reference, current release.",
    "vuln.ask": "Ask the assistant",
    "chat.title": "Assistant",
    "chat.sub": "Ask about a finding from this audit.",
    "chat.threads": "Threads",
    "chat.t1": "Login finding",
    "chat.t2": "Search box",
    "chat.t3": "Profile update",
    "chat.you": "Why does the login finding matter?",
    "chat.ai": "The lookup is built from the typed name, so the impact is access to account data. A safer shape keeps that name separate from the query text.",
    "chat.ph": "Ask about this finding",
    "chat.send": "Send",
    "chat.impact": "Impact",
    "chat.simpler": "Simpler fix",
    "chat.p1": "What is the impact of this finding?",
    "chat.p2": "Explain the recommended change in simple terms.",
    "chat.reply": "This layout does not call a model. The reply stays fixed.",
    "chat.open": "Open findings",
    "chat.full": "Full report",
    "chat.count": "24 findings",
    "hist.sub": "Previous audits for this account.",
    "hist.total": "Total scans",
    "hist.month": "This month",
    "hist.progress": "Progress",
    "type.address": "Address",
    "type.file": "File",
    "note.sub": "Updates from scans and the workspace.",
    "note.read": "Mark all read",
    "filter.all": "All",
    "filter.critical": "Critical",
    "filter.scans": "Scans",
    "filter.system": "System",
    "n1.t": "Critical finding on the login screen",
    "n1.b": "Open the report to read it.",
    "n1.btn": "Open report",
    "n1.time": "2h ago",
    "n2.t": "Scan completed · api.example.com",
    "n2.b": "The report is ready.",
    "n2.btn": "View report",
    "n2.time": "5h ago",
    "n3.t": "Scan failed · legacy.example.com",
    "n3.b": "This run did not finish.",
    "n3.time": "2d ago",
    "n4.t": "Maintenance window",
    "n4.b": "A scheduled note for the workspace.",
    "n4.time": "5d ago",
    "set.sub": "Account details and preferences.",
    "set.demo": "Demo user",
    "set.name": "Name",
    "set.prefs": "Preferences",
    "set.theme": "Light mode",
    "set.themeAria": "Light mode",
    "theme.toDark": "Switch to dark mode",
    "theme.toLight": "Switch to light mode",
    "set.lang": "Language",
    "set.mailScan": "Email when a scan finishes",
    "set.mailScanAria": "Email when a scan finishes",
    "set.mailCrit": "Email for critical findings",
    "set.mailCritAria": "Email for critical findings",
  },
  ar: {
    "meta.title": "AISAWA",
    "brand.sub": "المدقق",
    "nav.features": "المزايا",
    "nav.method": "الأسلوب",
    "nav.arch": "البنية البرمجية",
    "nav.about": "عن المشروع",
    "nav.login": "دخول",
    "nav.signup": "حساب جديد",
    "nav.dashboard": "لوحة التحكم",
    "nav.newScan": "فحص جديد",
    "nav.reports": "التقارير",
    "nav.history": "السجل",
    "nav.assistant": "المساعد",
    "nav.notifications": "التنبيهات",
    "nav.settings": "الإعدادات",
    "nav.welcome": "العودة للترحيب",
    "hero.kicker": "جامعة فلسطين",
    "hero.tagline": "الذكاء الأمني لمراجعة الشيفرات",
    "hero.title": "نتائج أمنية مكتوبة بحيث يتصرف المطوّر.",
    "hero.lede": "يقرأ المدقق شيفرة بايثون وجافاسكربت التي يقدّمها صاحب الحساب، ثم يشرح النتيجة وشكلًا أأمن للشيفرة.",
    "hero.primary": "ابدأ فحصًا",
    "hero.secondary": "اعرض مساحة العمل",
    "hero.m1": "مراجعة برمجية ثابتة",
    "hero.m2": "محرك بايثون وجافاسكربت",
    "hero.m3": "حقن SQL · XSS · CSRF",
    "arch.title": "مبني لسرعة ودقة المطوّر",
    "arch.sub": "صُمم وفق معايير مشروع التخرج في جامعة فلسطين. مع مراجعة ثابتة آمنة تمامًا للشيفرات البرمجية بدون اختراق أو إرسال بيانات.",
    "preview.bar": "تقرير أمني · api.example.com",
    "cap.title": "ماذا تضم مساحة العمل",
    "cap.sub": "أربعة أجزاء لفحص واحد، من الملف إلى التقرير.",
    "cap.1.t": "الفحص",
    "cap.1.d": "عنوان، أو ملف مشروع، أو مقطع ملصوق.",
    "cap.2.t": "الشرح",
    "cap.2.d": "ملاحظة قصيرة عن النتيجة وسبب أهميتها.",
    "cap.3.t": "التصحيح",
    "cap.3.d": "الشكل الحالي بجانب شكل أأمن.",
    "cap.4.t": "التقرير",
    "cap.4.d": "الخطورة، والتصنيف، وسجل يمكن الرجوع إليه.",
    "method.title": "كيف يُعرض الفحص",
    "method.sub": "مراجعة ثابتة للشيفرة فقط. اختبار الاختراق الحي خارج هذا المشروع.",
    "step.1.t": "الجمع",
    "step.1.d": "يقدّم المالك شيفرة يحق له مراجعتها.",
    "step.2.t": "القراءة",
    "step.2.d": "تُذكر حقن SQL وXSS وCSRF بلغة واضحة.",
    "step.3.t": "الترتيب",
    "step.3.d": "يضع التقرير المسائل الأهم في البداية.",
    "cta.title": "افتح فحصًا تجريبيًا.",
    "cta.body": "الأرقام في الشاشات التالية ثابتة، لتحكم على الشكل.",
    "cta.btn": "ادخل",
    "foot.left": "AISAWA · جامعة فلسطين",
    "foot.right": "معاينة للشكل",
    "foot.teamLabel": "فريق مشروع التخرج",
    "foot.member1": "محمد ناهض اللوح",
    "foot.member2": "حاتم حسام أبو إسحاق",
    "foot.member3": "سند محمد شعث",
    "auth.loginTitle": "مرحبًا بعودتك",
    "auth.loginHint": "ادخل إلى مساحة العمل.",
    "auth.email": "البريد",
    "auth.emailPh": "name@university.edu",
    "auth.password": "كلمة المرور",
    "auth.passPh": "كلمة المرور",
    "auth.show": "إظهار",
    "auth.hide": "إخفاء",
    "auth.submit": "متابعة",
    "auth.new": "جديد هنا؟",
    "auth.create": "أنشئ حسابًا",
    "auth.signupTitle": "إنشاء حساب",
    "auth.signupHint": "يفتح مساحة العمل نفسها.",
    "auth.name": "الاسم",
    "auth.namePh": "اسمك",
    "auth.signupSubmit": "إنشاء الحساب",
    "auth.have": "لديك حساب؟",
    "search.ph": "ابحث في التقارير",
    "search.aria": "ابحث في التقارير",
    "bell.aria": "التنبيهات",
    "profile.aria": "الملف",
    "dash.sub": "الفحوصات، والنتائج المفتوحة، وآخر التقارير.",
    "stat.scans": "فحوصات الأمان",
    "stat.completed": "مكتمل",
    "stat.open": "نتائج مفتوحة",
    "stat.critical": "حرجة",
    "chart.title": "نشاط الفحص",
    "sev.title": "الخطورة",
    "sev.critical": "حرجة",
    "sev.high": "عالية",
    "sev.medium": "متوسطة",
    "sev.low": "منخفضة",
    "activity.title": "النشاط الأخير",
    "col.target": "الهدف",
    "col.status": "الحالة",
    "col.date": "التاريخ",
    "col.when": "الوقت",
    "col.type": "النوع",
    "col.view": "عرض",
    "col.report": "التقرير",
    "col.finding": "النتيجة",
    "col.category": "التصنيف",
    "col.severity": "الخطورة",
    "col.details": "التفاصيل",
    "st.running": "جارٍ",
    "st.completed": "مكتمل",
    "st.critical": "حرجة",
    "st.failed": "فشل",
    "st.progress": "قيد التنفيذ",
    "reports.title": "أحدث التقارير",
    "rep.1": "٣ حرجة · 28/10/2026",
    "rep.2": "١ عالية · 21/10/2026",
    "rep.3": "حرجة · التفاصيل",
    "scan.sub": "عنوان، أو ملفات المشروع، أو مقطع من الشيفرة.",
    "scan.url": "عنوان الموقع",
    "scan.urlLabel": "عنوان مصرّح به",
    "scan.files": "ملفات المشروع",
    "scan.drop": "أفلت ملفات بايثون أو جافاسكربت",
    "scan.fileHint": "أو اخترها من هذا الجهاز",
    "scan.paste": "الصق مقطعًا",
    "scan.source": "المصدر",
    "scan.pastePh": "الصق مقطع الشيفرة هنا",
    "scan.own": "هذا الهدف يخص صاحب الحساب.",
    "scan.start": "ابدأ الفحص",
    "prog.title": "تقدم الفحص",
    "prog.stages": "المراحل",
    "stage.1": "التحقق من المدخل",
    "stage.2": "تجهيز الهدف",
    "stage.3": "الفحص الأمني",
    "stage.4": "رصد الثغرات",
    "stage.5": "معالجة النتيجة",
    "stage.6": "الشرح",
    "stage.7": "التقرير",
    "prog.overall": "الإجمالي",
    "prog.elapsed": "المنقضي",
    "prog.marked": "المُعلَّم",
    "log.title": "سجل الأحداث",
    "log.1": "قُبل الفحص لـ api.example.com",
    "log.2": "أُضيفت الملفات إلى المراجعة الثابتة",
    "log.3": "عُلِّم مقطع ليُشرح لاحقًا",
    "log.4": "الشرح في الانتظار",
    "log.5": "التقرير غير جاهز",
    "prog.reportBtn": "اعرض التقرير",
    "report.title": "التقرير الأمني",
    "report.pdf": "تنزيل PDF",
    "report.findings": "النتائج",
    "report.categories": "التصنيفات",
    "report.score": "الدرجة",
    "report.sev": "الخطورة",
    "report.cats": "التصنيفات",
    "report.insightTitle": "ملاحظة",
    "report.insight": "كل نتيجة تعرض الكود الخاطئ، والكتابة الصحيحة حسب مرجع اللغة وآخر تحديث، والثغرة التي تبقى إذا بقي الكود كما هو.",
    "report.open": "افتح النتيجة",
    "report.table": "النتائج حسب الأولوية",
    "find.sqli": "حقن SQL في تسجيل الدخول",
    "find.xss": "نص برمجي منعكس في البحث",
    "find.csrf": "طلب يغيّر الحالة بلا تحقق",
    "find.info": "خطأ مفصّل في نموذج الدخول",
    "vuln.back": "العودة للتقرير",
    "vuln.sub": "بايثون · login.py · السطر الذي علّمه الماسح",
    "vuln.wrongTitle": "الكود الذي فيه خطأ",
    "vuln.stayTitle": "إذا بقي الكود هكذا",
    "vuln.stayBody": "تبقى ثغرة حقن SQL. يمكن أن يُطلب من قاعدة البيانات أكثر من البحث عن حساب واحد، فتُقرأ السجلات أو تُغيَّر من غير مالكها.",
    "vuln.guideTitle": "حسب مرجع اللغة وآخر تحديث",
    "vuln.guideBody": "توثيق بايثون الحالي يُبقي نص الأمر ثابتًا ويمرّر القيمة بجانبه. الكتابة الصحيحة هي:",
    "vuln.source": "المصدر: مرجع لغة بايثون، الإصدار الحالي.",
    "vuln.ask": "اسأل المساعد",
    "chat.title": "المساعد",
    "chat.sub": "اسأل عن نتيجة من هذا الفحص.",
    "chat.threads": "المحادثات",
    "chat.t1": "نتيجة الدخول",
    "chat.t2": "صندوق البحث",
    "chat.t3": "تحديث الملف",
    "chat.you": "لماذا تهم نتيجة تسجيل الدخول؟",
    "chat.ai": "البحث مبني من الاسم المكتوب، فالأثر هو الوصول إلى بيانات الحساب. الشكل الأأمن يُبقي الاسم منفصلًا عن نص الاستعلام.",
    "chat.ph": "اسأل عن هذه النتيجة",
    "chat.send": "إرسال",
    "chat.impact": "الأثر",
    "chat.simpler": "تصحيح أبسط",
    "chat.p1": "ما أثر هذه النتيجة؟",
    "chat.p2": "اشرح التغيير المقترح بعبارات بسيطة.",
    "chat.reply": "هذا الشكل لا يتصل بنموذج. الرد يبقى ثابتًا.",
    "chat.open": "نتائج مفتوحة",
    "chat.full": "التقرير كاملًا",
    "chat.count": "٢٤ نتيجة",
    "hist.sub": "فحوصات سابقة لهذا الحساب.",
    "hist.total": "كل الفحوصات",
    "hist.month": "هذا الشهر",
    "hist.progress": "التقدم",
    "type.address": "عنوان",
    "type.file": "ملف",
    "note.sub": "تحديثات الفحص ومساحة العمل.",
    "note.read": "تعليم الكل كمقروء",
    "filter.all": "الكل",
    "filter.critical": "حرجة",
    "filter.scans": "الفحوصات",
    "filter.system": "النظام",
    "n1.t": "نتيجة حرجة في شاشة الدخول",
    "n1.b": "افتح التقرير لقراءتها.",
    "n1.btn": "افتح التقرير",
    "n1.time": "قبل ساعتين",
    "n2.t": "اكتمل الفحص · api.example.com",
    "n2.b": "التقرير جاهز.",
    "n2.btn": "اعرض التقرير",
    "n2.time": "قبل ٥ ساعات",
    "n3.t": "فشل الفحص · legacy.example.com",
    "n3.b": "هذا التشغيل لم يكتمل.",
    "n3.time": "قبل يومين",
    "n4.t": "نافذة صيانة",
    "n4.b": "ملاحظة مجدولة لمساحة العمل.",
    "n4.time": "قبل ٥ أيام",
    "set.sub": "بيانات الحساب والتفضيلات.",
    "set.demo": "مستخدم تجريبي",
    "set.name": "الاسم",
    "set.prefs": "التفضيلات",
    "set.theme": "الوضع الفاتح",
    "set.themeAria": "الوضع الفاتح",
    "theme.toDark": "التبديل إلى الوضع الداكن",
    "theme.toLight": "التبديل إلى الوضع الفاتح",
    "set.lang": "اللغة",
    "set.mailScan": "بريد عند انتهاء الفحص",
    "set.mailScanAria": "بريد عند انتهاء الفحص",
    "set.mailCrit": "بريد للنتائج الحرجة",
    "set.mailCritAria": "بريد للنتائج الحرجة",
  },
};

function storedLang() {
  try { return localStorage.getItem("aisawa-lang"); } catch { return null; }
}
const params = new URLSearchParams(location.search);
let lang = params.get("lang") === "ar" || params.get("lang") === "en" ? params.get("lang") : storedLang() || "en";

function t(key) {
  return (STR[lang] && STR[lang][key]) || STR.en[key] || key;
}

function storedTheme() {
  try { return localStorage.getItem("aisawa-theme"); } catch { return null; }
}

function setTheme(theme, persist = true) {
  const next = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  const lightMode = next === "light";
  const setting = document.getElementById("theme");
  if (setting) setting.checked = lightMode;
  document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
    const label = lightMode ? t("theme.toDark") : t("theme.toLight");
    button.setAttribute("aria-label", label);
    button.title = label;
    const use = button.querySelector("use");
    if (use) use.setAttribute("href", lightMode ? "#i-moon" : "#i-sun");
  });
  if (persist) {
    try { localStorage.setItem("aisawa-theme", next); } catch { /* file preview */ }
  }
}

function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  document.title = t("meta.title");
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    if (el.dataset.frozen) return;
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
    el.placeholder = t(el.dataset.i18nPh);
  });
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    el.setAttribute("aria-label", t(el.dataset.i18nAria));
  });
  document.querySelectorAll("[data-i18n-prompt]").forEach((el) => {
    el.dataset.prompt = t(el.dataset.i18nPrompt);
  });
  document.querySelectorAll("[data-i18n-value]").forEach((el) => {
    if (document.activeElement === el) return;
    el.value = t(el.dataset.i18nValue);
  });
  document.querySelectorAll("[data-lang]").forEach((el) => {
    el.classList.toggle("is-on", el.dataset.lang === lang);
  });
  const langLabel = document.getElementById("langLabel");
  if (langLabel) {
    langLabel.textContent = lang === "ar" ? "EN" : "ع";
  }
  document.querySelectorAll("[data-lang-toggle] .lang-text").forEach((span) => {
    span.textContent = lang === "ar" ? "EN" : "ع";
  });
  document.querySelectorAll("[data-lang-toggle]").forEach((btn) => {
    const nextLangTitle = lang === "ar" ? "Switch to English" : "التبديل إلى العربية";
    btn.setAttribute("aria-label", nextLangTitle);
    btn.setAttribute("title", nextLangTitle);
  });
  setTheme(document.documentElement.dataset.theme || "light", false);
  const select = document.getElementById("lang");
  if (select) select.value = lang;
  const showBtn = document.querySelector("[data-toggle]");
  if (showBtn) {
    const input = document.getElementById(showBtn.dataset.toggle);
    showBtn.textContent = input && input.type === "text" ? t("auth.hide") : t("auth.show");
  }
  const crumb = document.getElementById("crumb");
  const view = location.hash.slice(1);
  if (crumb && TITLES[view]) crumb.textContent = t(TITLES[view]);
  try { localStorage.setItem("aisawa-lang", lang); } catch { /* file preview */ }
}

function setLang(next) {
  if (next !== "ar" && next !== "en") return;
  lang = next;
  applyLang();
}

function show(view) {
  if (!APP.has(view) && view !== "landing" && view !== "login" && view !== "signup") view = "landing";
  document.querySelectorAll("[data-screen]").forEach((el) => {
    el.hidden = el.dataset.screen !== view;
  });
  document.getElementById("shell").hidden = !APP.has(view);
  const current = NAV[view] || view;
  document.querySelectorAll(".nav-link").forEach((el) => {
    el.classList.toggle("is-active", el.dataset.go === current);
  });
  const crumb = document.getElementById("crumb");
  if (crumb && TITLES[view]) crumb.textContent = t(TITLES[view]);
  if (location.hash !== `#${view}`) history.replaceState(null, "", `#${view}`);
  document.body.classList.remove("nav-open");
  const menuBtn = document.getElementById("menuBtn");
  if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
  window.scrollTo(0, 0);
}

document.addEventListener("click", (event) => {
  const themeButton = event.target.closest("[data-theme-toggle]");
  if (themeButton) {
    setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
    return;
  }
  const langBtn = event.target.closest("[data-lang]");
  if (langBtn) {
    setLang(langBtn.dataset.lang);
    return;
  }
  const langToggleBtn = event.target.closest("[data-lang-toggle]");
  if (langToggleBtn) {
    setLang(lang === "ar" ? "en" : "ar");
    return;
  }
  const topbarLangBtn = event.target.closest("#langBtn");
  if (topbarLangBtn) {
    setLang(lang === "ar" ? "en" : "ar");
    return;
  }
  const prompt = event.target.closest("[data-prompt]");
  if (prompt) {
    const input = document.getElementById("chat-input");
    input.value = prompt.dataset.prompt;
    input.focus();
    return;
  }
  const toggle = event.target.closest("[data-toggle]");
  if (toggle) {
    const input = document.getElementById(toggle.dataset.toggle);
    const hidden = input.type === "password";
    input.type = hidden ? "text" : "password";
    toggle.textContent = hidden ? t("auth.hide") : t("auth.show");
    return;
  }
  const scroll = event.target.closest("[data-scroll]");
  if (scroll) {
    show("landing");
    document.getElementById(scroll.dataset.scroll)?.scrollIntoView({ behavior: "smooth" });
    return;
  }
  const go = event.target.closest("[data-go]");
  if (!go) return;
  event.preventDefault();
  show(go.dataset.go);
});

document.getElementById("login-form")?.addEventListener("submit", (event) => {
  event.preventDefault();
  show("dashboard");
});
document.getElementById("signup-form")?.addEventListener("submit", (event) => {
  event.preventDefault();
  show("dashboard");
});
document.getElementById("lang")?.addEventListener("change", (event) => setLang(event.target.value));
document.getElementById("theme")?.addEventListener("change", (event) => {
  setTheme(event.target.checked ? "light" : "dark");
});
document.getElementById("mark-read")?.addEventListener("click", () => {
  document.querySelectorAll(".note").forEach((note) => note.classList.add("read"));
});
document.querySelectorAll("[data-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-filter]").forEach((item) => item.classList.toggle("is-on", item === button));
    const kind = button.dataset.filter;
    document.querySelectorAll(".note").forEach((note) => {
      note.hidden = kind !== "all" && note.dataset.kind !== kind;
    });
  });
});

const drop = document.getElementById("drop");
const file = document.getElementById("file");
const fileLabel = document.getElementById("file-label");
function showFiles(list) {
  const names = [...list].map((item) => item.name);
  if (!names.length) {
    delete fileLabel.dataset.frozen;
    fileLabel.textContent = t("scan.fileHint");
    return;
  }
  fileLabel.dataset.frozen = "1";
  fileLabel.textContent = names.join(", ");
}
drop?.addEventListener("dragover", (event) => {
  event.preventDefault();
  drop.classList.add("is-hot");
});
drop?.addEventListener("dragleave", () => drop.classList.remove("is-hot"));
drop?.addEventListener("drop", (event) => {
  event.preventDefault();
  drop.classList.remove("is-hot");
  showFiles(event.dataTransfer.files);
});
file?.addEventListener("change", () => showFiles(file.files));

document.getElementById("chat-form")?.addEventListener("submit", (event) => {
  event.preventDefault();
  const input = document.getElementById("chat-input");
  const text = input.value.trim();
  if (!text) return;
  const thread = document.getElementById("thread");
  const you = document.createElement("div");
  you.className = "bubble you";
  you.textContent = text;
  const reply = document.createElement("div");
  reply.className = "bubble ai";
  reply.textContent = t("chat.reply");
  thread.append(you, reply);
  input.value = "";
  thread.scrollTop = thread.scrollHeight;
});

window.addEventListener("hashchange", () => show(location.hash.slice(1)));
const initialTheme = storedTheme() || (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
setTheme(initialTheme, false);
applyLang();
show(location.hash.slice(1) || "landing");

const menuBtn = document.getElementById("menuBtn");
const sideCloseBtn = document.getElementById("sideCloseBtn");
const scrim = document.querySelector(".scrim");

function closeSidebar() {
  document.body.classList.remove("nav-open");
  menuBtn?.setAttribute("aria-expanded", "false");
}

function toggleSidebar() {
  const isOpen = document.body.classList.toggle("nav-open");
  menuBtn?.setAttribute("aria-expanded", isOpen ? "true" : "false");
}

menuBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  toggleSidebar();
});

sideCloseBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  closeSidebar();
});

scrim?.addEventListener("click", closeSidebar);

// Close sidebar on pressing Escape
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && document.body.classList.contains("nav-open")) {
    closeSidebar();
  }
});
