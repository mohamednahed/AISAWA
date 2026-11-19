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
    "foot.member2": "Hatem Husam Abo Ishaq",
    "foot.member3": "Sanad Mohammed Shat",
    "auth.backHome": "Back to home",
    "auth.suHeading": "Secure Your Digital World",
    "auth.suSub": "Take control of your website security with AI-powered vulnerability detection and intelligent security insights.",
    "auth.suWhyTitle": "Why Choose Auditor AISAWA?",
    "auth.b1.t": "AI-Powered Analysis",
    "auth.b1.d": "Leverage artificial intelligence to identify potential security vulnerabilities.",
    "auth.b2.t": "Smart Vulnerability Detection",
    "auth.b2.d": "Discover common website security weaknesses.",
    "auth.b3.t": "Detailed Security Reports",
    "auth.b3.d": "Understand vulnerabilities and their potential risks.",
    "auth.b4.t": "Actionable Recommendations",
    "auth.b4.d": "Get practical suggestions to improve website security.",
    "auth.loginHeading": "Welcome Back, Auditor!",
    "auth.loginSub": "Your website security journey continues here. Access intelligent insights and keep your digital assets protected.",
    "auth.loginToolkitTitle": "Your Security Toolkit",
    "auth.tb1.t": "Intelligent Security Scanning",
    "auth.tb1.d": "Analyze websites for potential vulnerabilities.",
    "auth.tb2.t": "Comprehensive Reports",
    "auth.tb2.d": "Review security findings in an organized dashboard.",
    "auth.tb3.t": "Smart Recommendations",
    "auth.tb3.d": "Improve your website security with AI-assisted guidance.",
    "auth.suBrandSub": "AI-Powered Website Security Auditor",
    "auth.loginBrandSub": "AI Security Platform",
    "auth.signupTitle": "Create Your Account",
    "auth.signupHint": "Join Auditor AISAWA and start securing your digital assets.",
    "auth.loginTitle": "Welcome Back",
    "auth.loginHint": "Sign in to access your security dashboard.",
    "auth.name": "Full Name",
    "auth.namePh": "Eng. Mohamed Allouh",
    "auth.email": "Email Address",
    "auth.emailPh": "name@university.edu",
    "auth.password": "Password",
    "auth.passPh": "Enter at least 8 characters",
    "auth.confirmPass": "Confirm Password",
    "auth.confirmPassPh": "Re-enter your password",
    "auth.terms": "I agree to the Terms of Service and Privacy Policy.",
    "auth.remember": "Remember Me",
    "auth.forgot": "Forgot Password?",
    "auth.signupSubmit": "Create Account",
    "auth.loginSubmit": "Sign In",
    "auth.have": "Already have an account?",
    "auth.login": "Log in",
    "auth.noAccount": "Don't have an account?",
    "auth.create": "Create one",
    "auth.resetTitle": "Reset Your Password",
    "auth.resetSub": "Enter your registered email address and we will send you a secure recovery link.",
    "auth.sendReset": "Send Recovery Link",
    "auth.backLogin": "Back to Sign In",
    "auth.resetSuccess": "Password recovery link has been sent to your email.",
    "auth.shieldBadge": "AI Defense Mesh Active · Real-time Inspection",
    "auth.vaultBadge": "Enterprise Authentication Vault · Zero Trust Protection",
    "auth.pwWeak": "Weak password",
    "auth.pwMedium": "Moderate password",
    "auth.pwStrong": "Strong password",
    "auth.pwHint": "Use 8+ characters with mixed case, numbers & symbols",
    "auth.errName": "Please enter your full name (at least 2 characters)",
    "auth.errEmail": "Please enter a valid email address",
    "auth.errPass": "Password must be at least 8 characters long",
    "auth.errMatch": "Passwords do not match",
    "auth.errTerms": "Please accept the Terms of Service to continue",
    "auth.errLoginPass": "Please enter your password",
    "auth.loadingSigning": "Signing in...",
    "auth.loadingCreating": "Creating account...",
    "auth.successLogin": "Authenticated! Welcome to Auditor AISAWA.",
    "auth.successSignup": "Account created! Preparing your dashboard...",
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
    "sev.total": "Total",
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
    "note.sub": "Live feed of security findings, scan outcomes, and intelligent vulnerability alerts.",
    "note.read": "Mark all as read",
    "note.activeCount": "3 Active",
    "note.markSingle": "Mark read",
    "note.unread": "New",
    "note.readStatus": "Read",
    "filter.all": "All",
    "filter.critical": "Critical (Red)",
    "filter.scans": "Scans (Blue)",
    "filter.resolved": "Resolved (Green)",
    "filter.system": "System",
    "n1.t": "Critical SQL Injection in login endpoint",
    "n1.pill": "Critical · High Strength",
    "n1.b": "Intelligent static analysis identified unvalidated user parameters within the database query at `/api/v1/auth/login`, permitting authentication bypass and unauthorized DB extraction.",
    "n1.target": "POST /api/v1/auth/login · Python / SQLAlchemy",
    "n1.vulnType": "SQL Injection · CVSS 9.8",
    "n1.btn": "View Security Report",
    "n1.time": "2h ago",
    "n2.t": "Comprehensive security scan completed · api.example.com",
    "n2.pill": "Scan Completed · Info",
    "n2.b": "Auditor AISAWA finished automated inspection of 142 endpoints and code components in 3m 40s. 3 medium warnings identified with remediation guidance.",
    "n2.target": "https://api.example.com · 142 Endpoints Inspected",
    "n2.vulnType": "Automated Audit · All Clear",
    "n2.btn": "View Scan Report",
    "n2.time": "5h ago",
    "n3.t": "Cross-Site Request Forgery (CSRF) confirmed patched & verified",
    "n3.pill": "Safe · Resolved",
    "n3.b": "Automated regression testing verified anti-CSRF token verification and SameSite strict cookies across profile modification forms. Vulnerability marked as resolved.",
    "n3.target": "PUT /api/v1/user/profile · CSRF Defense Active",
    "n3.vulnType": "Resolved Vulnerability · Safe",
    "n3.btn": "View Audit Log",
    "n3.time": "1d ago",
    "n4.t": "Stored XSS vulnerability detected in review comments",
    "n4.pill": "High Severity · XSS",
    "n4.b": "Unescaped HTML rendering discovered in user review inputs. Malicious payloads could execute scripts in administrator browsers and compromise session cookies.",
    "n4.target": "GET /dashboard/comments · Stored XSS",
    "n4.vulnType": "CWE-79 · CVSS 8.2",
    "n4.btn": "View Security Report",
    "n4.time": "2d ago",
    "n5.t": "AI security engine ruleset updated · Maintenance note",
    "n5.pill": "Platform · Maintenance",
    "n5.b": "OWASP Top 10 rule definitions and Python/JavaScript vulnerability heuristics updated to v2.4. Platform operations and scheduled scans remain active.",
    "n5.target": "AISAWA Engine v2.4 · Ruleset #4491",
    "n5.vulnType": "System Maintenance · Routine",
    "n5.btn": "Run Scan with New Rules",
    "n5.time": "5d ago",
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
    "foot.member3": "سند محمد شعت",
    "auth.backHome": "العودة للرئيسية",
    "auth.suHeading": "حماية عالمك الرقمي",
    "auth.suSub": "تحكّم في أمان موقعك واكتشف الثغرات الأمنية بذكاء اصطناعي فائق ورؤى أمنية دقيقة.",
    "auth.suWhyTitle": "لماذا تختار Auditor AISAWA؟",
    "auth.b1.t": "تحليل مدعوم بالذكاء الاصطناعي",
    "auth.b1.d": "تسخير الذكاء الاصطناعي لكشف الثغرات الأمنية المحتملة فورياً وبدقة.",
    "auth.b2.t": "كشف ذكي للثغرات",
    "auth.b2.d": "اكتشاف نقاط الضعف الشائعة في المواقع وحماية الكود البرمجي.",
    "auth.b3.t": "تقارير أمنية مفصلة",
    "auth.b3.d": "فهم الثغرات وتقييم مستويات المخاطر المحتملة بشكل واضح.",
    "auth.b4.t": "توصيات عملية قابلة للتنفيذ",
    "auth.b4.d": "الحصول على إرشادات وحلول برمجية عملية لتحسين مستوى الأمان.",
    "auth.loginHeading": "مرحباً بعودتك، أيها المدقق!",
    "auth.loginSub": "رحلة أمان موقعك مستمرة هنا. تصفح الرؤى الذكية وحافظ على حماية أصولك الرقمية.",
    "auth.loginToolkitTitle": "حقيبتك الأمنية الذكية",
    "auth.tb1.t": "فحص أمني فائق الذكاء",
    "auth.tb1.d": "تحليل المواقع واكتشاف الثغرات البرمجية في بيئة آمنة.",
    "auth.tb2.t": "تقارير شاملة ومصنفة",
    "auth.tb2.d": "مراجعة النتائج والتهديدات في لوحة تحكم منظمة واحترافية.",
    "auth.tb3.t": "توصيات ذكية مدعومة بالـ AI",
    "auth.tb3.d": "تحسين دفاعات موقعك عبر إرشادات برمجية يقدمها مساعد الذكاء الاصطناعي.",
    "auth.suBrandSub": "مدقق أمان المواقع بالذكاء الاصطناعي",
    "auth.loginBrandSub": "منصة الأمان بالذكاء الاصطناعي",
    "auth.signupTitle": "إنشاء حساب جديد",
    "auth.signupHint": "انضم إلى Auditor AISAWA وابدأ بتأمين أصولك ومواقعك الرقمية.",
    "auth.loginTitle": "تسجيل الدخول",
    "auth.loginHint": "سجّل الدخول للوصول إلى لوحة الأمان والمشاريع.",
    "auth.name": "الاسم الكامل",
    "auth.namePh": "م. محمد اللوح",
    "auth.email": "البريد الإلكتروني",
    "auth.emailPh": "name@university.edu",
    "auth.password": "كلمة المرور",
    "auth.passPh": "8 أحرف على الأقل",
    "auth.confirmPass": "تأكيد كلمة المرور",
    "auth.confirmPassPh": "أعد كتابة كلمة المرور",
    "auth.terms": "أوافق على شروط الخدمة وسياسة الخصوصية.",
    "auth.remember": "تذكرني",
    "auth.forgot": "نسيت كلمة المرور؟",
    "auth.signupSubmit": "إنشاء الحساب",
    "auth.loginSubmit": "تسجيل الدخول",
    "auth.have": "لديك حساب بالفعل؟",
    "auth.login": "تسجيل الدخول",
    "auth.noAccount": "ليس لديك حساب؟",
    "auth.create": "أنشئ حساباً جديداً",
    "auth.resetTitle": "استعادة كلمة المرور",
    "auth.resetSub": "أدخل بريدك الإلكتروني المسجل وسنرسل لك رابطاً آمناً لإعادة التعيين.",
    "auth.sendReset": "إرسال رابط الاستعادة",
    "auth.backLogin": "العودة لتسجيل الدخول",
    "auth.resetSuccess": "تم إرسال رابط استعادة كلمة المرور بنجاح إلى بريدك الإلكتروني.",
    "auth.shieldBadge": "درع الذكاء الاصطناعي نشط · فحص فوري للثغرات",
    "auth.vaultBadge": "خزنة المصادقة للمؤسسات · حماية الثقة الصفرية Zero-Trust",
    "auth.pwWeak": "كلمة مرور ضعيفة",
    "auth.pwMedium": "كلمة مرور متوسطة",
    "auth.pwStrong": "كلمة مرور قوية",
    "auth.pwHint": "استخدم 8 أحرف فأكثر مع أرقام ورموز وأحرف متنوعة",
    "auth.errName": "يرجى إدخال اسمك الكامل (حرفان على الأقل)",
    "auth.errEmail": "يرجى إدخال بريد إلكتروني صالح",
    "auth.errPass": "يجب ألا تقل كلمة المرور عن 8 أحرف",
    "auth.errMatch": "كلمتا المرور غير متطابقتين",
    "auth.errTerms": "يرجى الموافقة على شروط الخدمة للمتابعة",
    "auth.errLoginPass": "يرجى إدخال كلمة المرور",
    "auth.loadingSigning": "جارٍ تسجيل الدخول...",
    "auth.loadingCreating": "جارٍ إنشاء الحساب...",
    "auth.successLogin": "تم التحقق بنجاح! مرحباً بك في Auditor AISAWA.",
    "auth.successSignup": "تم إنشاء الحساب بنجاح! إعداد مساحة العمل...",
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
    "sev.total": "الإجمالي",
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
    "note.sub": "سجل مباشر لنتائج الفحص، الثغرات المكتشفة، وتنبيهات النظام الذكية مصنفة حسب القوة.",
    "note.read": "تعليم الكل كمقروء",
    "note.activeCount": "٣ تنبيهات نشطة",
    "note.markSingle": "تحديد كمقروء",
    "note.unread": "جديد",
    "note.readStatus": "مقروء",
    "filter.all": "الكل",
    "filter.critical": "حرجة (أحمر)",
    "filter.scans": "الفحوصات (أزرق)",
    "filter.resolved": "آمنة ومحلولة (أخضر)",
    "filter.system": "النظام",
    "n1.t": "ثغرة حقن SQL حرجة في مسار تسجيل الدخول",
    "n1.pill": "حرج · قوة عالية",
    "n1.b": "أظهر التحليل البرمجي الذكي وجود ثغرة عدم تطهير المدخلات داخل مسار المصادقة (/api/v1/auth/login)، مما يسمح بتخطي الحماية والوصول غير المصرح به لقاعدة البيانات دون صلاحيات.",
    "n1.target": "POST /api/v1/auth/login · بايثون / SQLAlchemy",
    "n1.vulnType": "حقن SQL · خطورة 9.8 CVSS",
    "n1.btn": "عرض التقرير الأمني",
    "n1.time": "قبل ساعتين",
    "n2.t": "اكتمل الفحص الشامل التلقائي لنطاق api.example.com",
    "n2.pill": "فحص مكتمل · معلوماتي",
    "n2.b": "أنهى محرك Auditor AISAWA فحص 142 نقطة نهاية وملف كود برمجي في 3 دقائق و 40 ثانية. تم حصر 3 ملاحظات متوسطة وتقديم إرشادات علاجية متكاملة.",
    "n2.target": "https://api.example.com · 142 نقطة فحص",
    "n2.vulnType": "فحص آلي · مؤشرات إيجابية",
    "n2.btn": "استعراض التقرير",
    "n2.time": "قبل ٥ ساعات",
    "n3.t": "تم تأكيد معالجة وترقيع ثغرة CSRF بنجاح بعد الفحص",
    "n3.pill": "آمن · تم الإصلاح",
    "n3.b": "أظهرت إعادة الفحص تطبيق رموز الحماية ضد CSRF وضبط ترويسات الأمان بدقة عالية. تم إغلاق الثغرة وتأكيد سلامة النموذج البرمجي تماماً.",
    "n3.target": "PUT /api/v1/user/profile · حماية مفعلة",
    "n3.vulnType": "ثغرة معالجة · مؤشر آمن",
    "n3.btn": "سجل التحقق والإصلاح",
    "n3.time": "قبل يوم واحد",
    "n4.t": "اكتشاف ثغرة عبر المواقع المخزنة (Stored XSS) في لوحة الملاحظات",
    "n4.pill": "عالي الخطورة · XSS",
    "n4.b": "تم رصد عدم تشفير مدخلات HTML قبل عرضها على واجهة المستخدم، مما قد يسمح بتشغيل نصوص خبيثة وسرقة جلسات الدخول للمشرفين.",
    "n4.target": "GET /dashboard/comments · Stored XSS",
    "n4.vulnType": "ثغرة XSS · خطورة 8.2 CVSS",
    "n4.btn": "عرض التقرير الأمني",
    "n4.time": "قبل يومين",
    "n5.t": "تحديث قواعد فحص الذكاء الاصطناعي وصيانة مجدولة للمنصة",
    "n5.pill": "تحديث المنصة · صيانة",
    "n5.b": "تم تحديث قواعد فحص OWASP Top 10 ونماذج تدقيق كود بايثون وجافاسكريبت لزيادة دقة الاكتشاف بنسبة 18%. كافة الفحوصات تستمر دون توقف.",
    "n5.target": "محرك AISAWA v2.4 · حزمة القواعد #4491",
    "n5.vulnType": "تحديث أمني · روتيني",
    "n5.btn": "تشغيل الفحص بالقواعد الجديدة",
    "n5.time": "قبل ٥ أيام",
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
  const pwToggle = event.target.closest("[data-toggle-pw]");
  if (pwToggle) {
    const inputId = pwToggle.dataset.togglePw;
    const input = document.getElementById(inputId);
    if (input) {
      const isHidden = input.type === "password";
      input.type = isHidden ? "text" : "password";
      const useEl = pwToggle.querySelector("use");
      if (useEl) {
        useEl.setAttribute("href", isHidden ? "#i-eye-off" : "#i-eye");
      }
    }
    return;
  }
  const openForgot = event.target.closest("#open-forgot-modal");
  if (openForgot) {
    const modal = document.getElementById("forgot-modal");
    if (modal) {
      modal.hidden = false;
      const err = document.getElementById("forgot-email-err");
      if (err) err.hidden = true;
      const ok = document.getElementById("forgot-success");
      if (ok) ok.hidden = true;
      const fgEmail = document.getElementById("forgot-email");
      const lgEmail = document.getElementById("login-email");
      if (fgEmail && lgEmail && lgEmail.value) fgEmail.value = lgEmail.value;
    }
    return;
  }
  const closeForgot = event.target.closest("#close-forgot-modal");
  if (closeForgot) {
    const modal = document.getElementById("forgot-modal");
    if (modal) modal.hidden = true;
    return;
  }
  if (event.target.id === "forgot-modal") {
    event.target.hidden = true;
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

let toastTimer = null;
function showAuthToast(msg, duration = 3200) {
  const toast = document.getElementById("auth-toast");
  const toastMsg = document.getElementById("auth-toast-msg");
  if (!toast || !toastMsg) return;
  toastMsg.textContent = msg;
  toast.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, duration);
}

function checkPasswordStrength(val) {
  if (!val) return 0;
  let score = 0;
  if (val.length >= 8) score++;
  if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score++;
  if (/[0-9]/.test(val) || /[^A-Za-z0-9]/.test(val)) score++;
  return score;
}

const suPassInput = document.getElementById("su-pass");
const suConfirmPassInput = document.getElementById("su-confirm-pass");
const suTrack = document.querySelector(".pw-meter-track");
const suPwTxt = document.getElementById("su-pw-txt");

function updatePasswordStrength() {
  if (!suPassInput || !suTrack || !suPwTxt) return;
  const val = suPassInput.value;
  if (!val) {
    suTrack.dataset.strength = "0";
    suPwTxt.textContent = t("auth.pwHint");
    suPwTxt.style.color = "var(--muted)";
    return;
  }
  const score = checkPasswordStrength(val);
  suTrack.dataset.strength = String(score);
  if (score === 1) {
    suPwTxt.textContent = t("auth.pwWeak");
    suPwTxt.style.color = "var(--critical)";
  } else if (score === 2) {
    suPwTxt.textContent = t("auth.pwMedium");
    suPwTxt.style.color = "var(--high)";
  } else {
    suPwTxt.textContent = t("auth.pwStrong");
    suPwTxt.style.color = "var(--ok)";
  }
}

function validatePassMatch() {
  const errEl = document.getElementById("su-confirm-err");
  if (!errEl || !suConfirmPassInput) return;
  if (suConfirmPassInput.value && suPassInput && suConfirmPassInput.value !== suPassInput.value) {
    errEl.textContent = t("auth.errMatch");
    errEl.hidden = false;
    suConfirmPassInput.closest(".auth-input-wrap")?.classList.add("has-error");
  } else {
    errEl.hidden = true;
    suConfirmPassInput.closest(".auth-input-wrap")?.classList.remove("has-error");
  }
}

suPassInput?.addEventListener("input", () => {
  updatePasswordStrength();
  validatePassMatch();
});
suConfirmPassInput?.addEventListener("input", validatePassMatch);

document.getElementById("signup-form")?.addEventListener("submit", (event) => {
  event.preventDefault();
  let isValid = true;
  const nameInput = document.getElementById("su-name");
  const emailInput = document.getElementById("su-email");
  const passInput = document.getElementById("su-pass");
  const confirmInput = document.getElementById("su-confirm-pass");
  const termsCheckbox = document.getElementById("su-terms");

  const nameErr = document.getElementById("su-name-err");
  const emailErr = document.getElementById("su-email-err");
  const passErr = document.getElementById("su-pass-err");
  const confirmErr = document.getElementById("su-confirm-err");
  const termsErr = document.getElementById("su-terms-err");

  // Validate Name
  if (!nameInput || !nameInput.value.trim() || nameInput.value.trim().length < 2) {
    if (nameErr) {
      nameErr.textContent = t("auth.errName");
      nameErr.hidden = false;
    }
    nameInput?.closest(".auth-input-wrap")?.classList.add("has-error");
    isValid = false;
  } else {
    if (nameErr) nameErr.hidden = true;
    nameInput.closest(".auth-input-wrap")?.classList.remove("has-error");
  }

  // Validate Email
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailInput || !emailInput.value.trim() || !emailRe.test(emailInput.value.trim())) {
    if (emailErr) {
      emailErr.textContent = t("auth.errEmail");
      emailErr.hidden = false;
    }
    emailInput?.closest(".auth-input-wrap")?.classList.add("has-error");
    isValid = false;
  } else {
    if (emailErr) emailErr.hidden = true;
    emailInput.closest(".auth-input-wrap")?.classList.remove("has-error");
  }

  // Validate Password
  if (!passInput || !passInput.value || passInput.value.length < 8) {
    if (passErr) {
      passErr.textContent = t("auth.errPass");
      passErr.hidden = false;
    }
    passInput?.closest(".auth-input-wrap")?.classList.add("has-error");
    isValid = false;
  } else {
    if (passErr) passErr.hidden = true;
    passInput.closest(".auth-input-wrap")?.classList.remove("has-error");
  }

  // Validate Confirm Password
  if (!confirmInput || !confirmInput.value || confirmInput.value !== passInput?.value) {
    if (confirmErr) {
      confirmErr.textContent = t("auth.errMatch");
      confirmErr.hidden = false;
    }
    confirmInput?.closest(".auth-input-wrap")?.classList.add("has-error");
    isValid = false;
  } else {
    if (confirmErr) confirmErr.hidden = true;
    confirmInput.closest(".auth-input-wrap")?.classList.remove("has-error");
  }

  // Validate Terms
  if (termsCheckbox && !termsCheckbox.checked) {
    if (termsErr) {
      termsErr.textContent = t("auth.errTerms");
      termsErr.hidden = false;
    }
    isValid = false;
  } else if (termsErr) {
    termsErr.hidden = true;
  }

  if (!isValid) return;

  const btn = document.getElementById("su-submit-btn");
  const spinner = btn?.querySelector(".btn-spinner");
  const label = btn?.querySelector(".btn-text");
  if (btn) btn.disabled = true;
  if (spinner) spinner.hidden = false;
  if (label) label.textContent = t("auth.loadingCreating");

  setTimeout(() => {
    if (btn) btn.disabled = false;
    if (spinner) spinner.hidden = true;
    if (label) label.textContent = t("auth.signupSubmit");
    showAuthToast(t("auth.successSignup"));
    setTimeout(() => {
      show("dashboard");
    }, 500);
  }, 700);
});

document.getElementById("login-form")?.addEventListener("submit", (event) => {
  event.preventDefault();
  let isValid = true;
  const emailInput = document.getElementById("login-email");
  const passInput = document.getElementById("login-pass");
  const rememberChk = document.getElementById("login-remember");

  const emailErr = document.getElementById("login-email-err");
  const passErr = document.getElementById("login-pass-err");

  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailInput || !emailInput.value.trim() || !emailRe.test(emailInput.value.trim())) {
    if (emailErr) {
      emailErr.textContent = t("auth.errEmail");
      emailErr.hidden = false;
    }
    emailInput?.closest(".auth-input-wrap")?.classList.add("has-error");
    isValid = false;
  } else {
    if (emailErr) emailErr.hidden = true;
    emailInput.closest(".auth-input-wrap")?.classList.remove("has-error");
  }

  if (!passInput || !passInput.value) {
    if (passErr) {
      passErr.textContent = t("auth.errLoginPass");
      passErr.hidden = false;
    }
    passInput?.closest(".auth-input-wrap")?.classList.add("has-error");
    isValid = false;
  } else {
    if (passErr) passErr.hidden = true;
    passInput.closest(".auth-input-wrap")?.classList.remove("has-error");
  }

  if (!isValid) return;

  if (rememberChk && rememberChk.checked) {
    try { localStorage.setItem("aisawa-remember-email", emailInput.value.trim()); } catch {}
  } else {
    try { localStorage.removeItem("aisawa-remember-email"); } catch {}
  }

  const btn = document.getElementById("login-submit-btn");
  const spinner = btn?.querySelector(".btn-spinner");
  const label = btn?.querySelector(".btn-text");
  if (btn) btn.disabled = true;
  if (spinner) spinner.hidden = false;
  if (label) label.textContent = t("auth.loadingSigning");

  setTimeout(() => {
    if (btn) btn.disabled = false;
    if (spinner) spinner.hidden = true;
    if (label) label.textContent = t("auth.loginSubmit");
    showAuthToast(t("auth.successLogin"));
    setTimeout(() => {
      show("dashboard");
    }, 500);
  }, 700);
});

document.getElementById("forgot-form")?.addEventListener("submit", (event) => {
  event.preventDefault();
  const emailInput = document.getElementById("forgot-email");
  const emailErr = document.getElementById("forgot-email-err");
  const successAlert = document.getElementById("forgot-success");
  const btn = document.getElementById("forgot-submit-btn");

  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailInput || !emailInput.value.trim() || !emailRe.test(emailInput.value.trim())) {
    if (emailErr) {
      emailErr.textContent = t("auth.errEmail");
      emailErr.hidden = false;
    }
    return;
  }
  if (emailErr) emailErr.hidden = true;

  if (btn) {
    btn.disabled = true;
    const sp = btn.querySelector(".btn-spinner");
    if (sp) sp.hidden = false;
  }

  setTimeout(() => {
    if (btn) {
      btn.disabled = false;
      const sp = btn.querySelector(".btn-spinner");
      if (sp) sp.hidden = true;
    }
    if (successAlert) successAlert.hidden = false;
    showAuthToast(t("auth.resetSuccess"));
    setTimeout(() => {
      const modal = document.getElementById("forgot-modal");
      if (modal) modal.hidden = true;
    }, 2200);
  }, 800);
});

try {
  const savedEmail = localStorage.getItem("aisawa-remember-email");
  if (savedEmail) {
    const loginEmail = document.getElementById("login-email");
    if (loginEmail) loginEmail.value = savedEmail;
  }
} catch {}
document.getElementById("lang")?.addEventListener("change", (event) => setLang(event.target.value));
document.getElementById("theme")?.addEventListener("change", (event) => {
  setTheme(event.target.checked ? "light" : "dark");
});
function updateNotificationStats() {
  const notes = document.querySelectorAll(".note");
  const unreadCount = document.querySelectorAll(".note:not(.read)").length;
  const counterEl = document.getElementById("note-active-counter");
  if (counterEl) {
    const isAr = document.documentElement.lang === "ar";
    if (unreadCount === 0) {
      counterEl.textContent = isAr ? "لا توجد تنبيهات جديدة" : "All Caught Up";
      counterEl.classList.add("all-read");
    } else {
      counterEl.textContent = isAr ? `${unreadCount} نشطة` : `${unreadCount} Active`;
      counterEl.classList.remove("all-read");
    }
  }
  const bellDot = document.querySelector(".icon-btn[data-go='notifications'] .dot");
  if (bellDot) {
    bellDot.style.display = unreadCount > 0 ? "block" : "none";
  }
}

document.getElementById("mark-read")?.addEventListener("click", () => {
  document.querySelectorAll(".note").forEach((note) => {
    note.classList.add("read");
    const badge = note.querySelector(".note-state-badge");
    if (badge) {
      badge.className = "note-state-badge is-read";
      badge.textContent = t("note.readStatus");
    }
  });
  updateNotificationStats();
});

document.querySelectorAll(".note-mark-single").forEach((button) => {
  button.addEventListener("click", (e) => {
    e.stopPropagation();
    const note = button.closest(".note");
    if (!note) return;
    const isRead = note.classList.toggle("read");
    const badge = note.querySelector(".note-state-badge");
    if (badge) {
      badge.className = isRead ? "note-state-badge is-read" : "note-state-badge unread";
      badge.textContent = isRead ? t("note.readStatus") : t("note.unread");
    }
    updateNotificationStats();
  });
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
