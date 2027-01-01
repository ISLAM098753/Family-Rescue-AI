import { db } from "@/db";
import {
  findings,
  artifacts,
  roadmapItems,
  testResults,
  type Finding,
  type Artifact,
  type RoadmapItem,
  type TestResult,
} from "@/db/schema";
import { count } from "drizzle-orm";
import { artifactSeeds } from "@/lib/artifacts";

type FindingSeed = Omit<Finding, "id">;

export const findingSeeds: FindingSeed[] = [
  {
    slug: "npms-uid-policy",
    title: "عزل الشبكة الحقيقي يتم عبر سياسة UID في NetworkPolicyManagerService",
    category: "شبكة",
    summary:
      "الآليات الوحيدة التي تعزل تطبيقاً آخر على مستوى النظام هي setUidPolicy عبر MANAGE_NETWORK_POLICY، وسلاسل fw/netd في النواة. أي حل آخر إما مرئي للمستخدم أو غير مضمون.",
    detail:
      "الخدمة تحمل تعليقاً صريحاً في كودها الأصلي: «TODO: keep whitelist of system-critical services that should never have rules enforced» — أي أن النظام نفسه يبني قائمة استثناء خدمات حرجة، وهي بالضبط القناة التي تحتاجها الاستغاثة. فرع LineageOS أضاف عزلاً مخصصاً لكل UID عبر سلسلة fw_isolation مع توليد onLost لكل التطبيقات المعزولة ثم إعادة ربطها عند إلغاء العزل، وهو ما يحقق الأثر نفسه بالكامل من الطبقة السفلية لا من الواجهة.",
    sourceLabel: "android.googlesource — NetworkPolicyManagerService.java",
    sourceUrl: "https://android.googlesource.com/platform/frameworks/base/+/b5d4f97126d1b64630af659f90d40f6516a494f6/services/java/com/android/server/net/NetworkPolicyManagerService.java",
    confidence: "متحقق من المصدر",
    sortOrder: 1,
  },
  {
    slug: "vpn-icon-breaks-facade",
    title: "جدار الحماية المبني على VPN يكسر الواجهة الظاهرية للاستغاثة",
    category: "شبكة",
    summary:
      "أي حل بلا جذر يستخدم VpnService، وAndroid يعرض أيقونة مفتاح VPN وإشعاراً دائماً في شريط الحالة — وهو بالضبط الإشارة التي لا يجوز أن يراها المعتدي.",
    detail:
      "القيود الموثقة: مفتاح VPN ظاهر دائماً، يوجد فتحة VPN واحدة فقط (يحل أي تطبيق آخر محلها)، تطبيقات UID النظامي لا يمكن توجيهها إلى النفق، ولا يمكن تشغيله إلى جانب VPN آخر. أضاف إلى ذلك أن صلاحيات setUidPolicy وnetd لا تصل لتطبيق موقّع عادي إطلاقاً. الخلاصة الهندسية: هذا المسار صالح كحل مؤقت للاختبار أو كنسخة للأجهزة المتوافقة، وغير صالح لوضع الاستغاثة حيث يجب ألا يظهر أي أثر.",
    sourceLabel: "developer.android.com — VPN / Connectivity docs",
    sourceUrl: "https://developer.android.com/develop/connectivity/vpn",
    confidence: "متحقق من المصدر",
    sortOrder: 2,
  },
  {
    slug: "privapp-allowlist-same-partition",
    title: "ملف السماح يجب أن يكون على نفس القسم، وغيابه يمنع الإقلاع",
    category: "AOSP",
    summary:
      "privapp-permissions-*.xml يُقرأ من نفس القسم الذي يحمل الـ APK؛ على بناء يفرض القائمة تُسقط أي ميزة مميزة غير مذكورة ويتعطل الإقلاع.",
    detail:
      "التطبيق في /system/priv-app يستدعي المزايا ذات protectionLevel signature|privileged، والنظام لا يمنحها إلا إذا كانت مدرجة في القائمة. المزايا ذات المستوى dangerous لا تُدرج هناك أصلاً بل في ملف default-permissions يقرأه DefaultPermissionGrantPolicy عند التجهيز. التطبيق المميز غير الموقّع بمفتاح المنصة يبقى في دومين priv_app ولا يحصل على مزايا signature.",
    sourceLabel: "source.android.com — Privileged permission allowlist",
    sourceUrl: "https://source.android.com/docs/core/permissions/perms-allowlist",
    confidence: "متحقق من المصدر",
    sortOrder: 3,
  },
  {
    slug: "platform-key-ladder",
    title: "سلّم الصلاحيات خمس درجات ولا يُتخطى",
    category: "AOSP",
    summary:
      "تطبيق عادي ← نظام في /system/app ← مميز في /system/priv-app ← موقّع بمفتاح المنصة ← دومين platform_app. كل درج يضيف صلاحيات ويُتحقق منه بـ dumpsys.",
    detail:
      "التحقق العملي: flags= و privateFlags= تُظهر FLAG_SYSTEM، وسطر REBOOT: granted يؤكد منح الميزة المميزة، وسياق SELinux u:r:platform_app:s0 يؤكد التوقيع الصحيح. مفتاح المنصة ملفان منشوران في مستودع AOSP: platform.pk8 و platform.x509.pem. تحفّظ: صور Google APIs المبنية من AOSP لا تقبل التوقيع بمفتاح آخر، وصورة Google Play لا تقبل adb root إطلاقاً. ومن Android 15، التطبيق الموقّع بمفتاح المنصة خارج صورة النظام يحتاج قائمة سماح منفصلة — تُفرض على بناءات non-debuggable فقط.",
    sourceLabel: "Ignit Group — What actually makes an Android app a system app",
    sourceUrl: "https://ignit.group/blog/what-actually-makes-an-android-app-a-system-app",
    confidence: "مرجح",
    sortOrder: 4,
  },
  {
    slug: "factory-reset-boundary",
    title: "البقاء بعد إعادة ضبط المصنع يأتي من قسم النظام وحده",
    category: "AOSP",
    summary:
      "إعادة ضبط المصنع تمسح /data فقط. كل ما في /system و /system_ext و /product يبقى. Device Owner مخزّن في /data فيزول معها.",
    detail:
      "وهذا يفصل النسختين بوضوح: النسخة المستقلة تفقد الحماية بعد إعادة الضبط لأن Device Owner وبيانات التطبيق في /data، أما النسخة المدمجة في صورة النظام فتبقى موجودة وتعود للعمل فور الإقلاع التالي. شرط واحد: قسم النظام لم يُستبدل (لم يُفكّ ROM آخر أو OTA لصورة مختلفة).",
    sourceLabel: "developer.android.com — Device owner / dedicated devices",
    sourceUrl: "https://developer.android.com/work/dpc/dedicated-devices",
    confidence: "مرجح",
    sortOrder: 5,
  },
  {
    slug: "win10-kvm-blocked",
    title: "Cuttlefish غير موثوق على Windows 10 لأن KVM داخل WSL2 غير مفعّل فعلياً",
    category: "ويندوز",
    summary:
      "Cuttlefish يتطلب /dev/kvm. تفعيل nestedVirtualization على Windows 10 لا يكفي: خدمة HCS في ويندوز 10 لا تُرجع استعلام قدرات المعالج الذي يحتاجه WSL.",
    detail:
      "إصلاح هذا المسار معلّق كطلب سحب لم يصل إلى الإصدار المستقر (WSL PR #41914) ويحتاج بناء WSL تجريبياً غير موقّع. على ويندوز 11 يُفعَّل بالافتراضي. الخلاصة: على جهاز Windows 10، المسار العملي للمحاكاة هو Android Emulator بتسريع QEMU/WHPX، ويُؤجَّل Cuttlefish إلى ماكينة Linux أو CI. بديل مفتوح المصدر يستحق المتابعة: حزمة ika التي تشغّل LineageOS (Android 16) داخل Cuttlefish عبر WSL2 بحزم مخصصة.",
    sourceLabel: "microsoft/WSL PR #41914 + ملاحظات التشغيل على ويندوز 10",
    sourceUrl: "https://github.com/microsoft/WSL/pull/41914",
    confidence: "مرجح",
    sortOrder: 6,
  },
  {
    slug: "aosp-real-cost",
    title: "بناء AOSP كامل: 400 غيغا و64 غيغا ذاكرة كحد أدنى رسمي",
    category: "ويندوز",
    summary:
      "250 غيغا لجلب المصدر و150 غيغا للبناء. البناء المجزّأ لا يُغني عن مزامنة الشجرة كاملة أولاً.",
    detail:
      "تجربة عملية منشورة على 16 غيغا ذاكرة مع 32 غيغا swap استغرقت نحو 8 ساعات للبناء الأول مقابل 6 ساعات على 64 غيغا — أي أن الحد الأدنى الرسمي قابل للاختراق بتبديل لكن يبقى البعد الزمني كبيراً. التوصية: بناء مكوّنات محددة (services.jar أو SystemUI) عند الحاجة فقط، أو استخدام CI/VM سحابي بناءً مستقل.",
    sourceLabel: "AOSP build requirements + تجربة عملية منشورة",
    sourceUrl: "https://source.android.com/docs/setup/start/requirements",
    confidence: "متحقق من المصدر",
    sortOrder: 7,
  },
  {
    slug: "writable-system-ladder",
    title: "سلّم جعل القسم قابلاً للكتابة على المحاكي موثق بثلاثة مصادر مستقلة",
    category: "AOSP",
    summary:
      "emulator -writable-system ← adb root ← adb disable-verity ← adb reboot ← adb remount ← push ← chmod 644 ← reboot.",
    detail:
      "الترتيب مهم: disable-verity يتطلب إعادة إقلاع قبل remount، و chmod 644 إلزامي وإلا رفض النظام تشغيل الملف. بعد الإقلاع يتحقق الأمر من dumpsys package وظهور privateFlags=.PRIVILEGED وسياق SELinux الصحيح. صور google_apis تقبل adb root، وصور google_apis_playstore لا تقبله.",
    sourceLabel: "ثلاثة مصادر مستقلة متطابقة في الخطوات",
    sourceUrl: "https://ignit.group/blog/what-actually-makes-an-android-app-a-system-app",
    confidence: "متحقق من المصدر",
    sortOrder: 8,
  },
  {
    slug: "duress-first-check",
    title: "فحص خانة الاستغاثة يسبق الفحص الأساسي ويُعيد الاستجابة نفسها",
    category: "استغاثة",
    summary:
      "ترتيب المقارنة لا يُترك للصدفة: تُفحص خانة الاستغاثة أولاً، وتُعاد نفس الاستجابة وبنفس زمن التنفيذ، وإلا كُشف الفرق.",
    detail:
      "المشاريع المفتوحة التي نفذت خانة مزدوجة تعتمد ثلاثة قواعد: (1) فحص الاستغاثة قبل الأساسي لمنع تصادم الخانتين، (2) تخزين الخانتين في مسار واحد بحجم وشكل متساويين حتى لا يظهر أي فرق في الملفات، (3) لا يوجد أي إعداد أو اسم ملف أو علامة يشير إلى وجود خانة ثانية. فشل أي بند منها يعني أن المعتدي يستطيع تمييز الوضع بفحص بسيط.",
    sourceLabel: "مشاريع مفتوحة المصدر: duress-vault، Krypton Vault، CanaryDuressLock",
    sourceUrl: "https://github.com/dsidxavekko/duress-vault",
    confidence: "مرجح",
    sortOrder: 9,
  },
  {
    slug: "hiding-notifications",
    title: "إخفاء إشعارات التطبيقات وهمي من تطبيق عادي",
    category: "استغاثة",
    summary:
      "NotificationManagerService هو المسئول عن عرض الإشعارات؛ الوصول إليه يتطلب ميزة نظامية أو تعديل framework، وتطبيق عادي يستطيع فقط إخفاء إشعارات نفسه.",
    detail:
      "وهذا ينطبق على بقية أوامر «الإيقاف الظاهري»: إخفاء أيقونة VPN، إخفاء مؤشر الشبكة، تعطيل زر إعادة التشغيل، منع فتح الإعدادات. كلها أوامر في خدمات نظام. القاعدة المعمارية: لا تُبنى الواجهة الظاهرية على واجهة تطبيق، بل على الطبقة التي تُظهر الواجهة نفسها.",
    sourceLabel: "حدود تطبيق Android العادي — وثيقة مواصفات المشروع",
    sourceUrl: "https://github.com/ISLAM098753/Family-Rescue-AI",
    confidence: "مرجح",
    sortOrder: 10,
  },
  {
    slug: "signature-only-not-enough",
    title: "التوقيع بمفتاح المنصة وحده لا يكفي؛ القائمة والدومين شرطان منفصلان",
    category: "AOSP",
    summary:
      "التوقيع يمنح مزايا signature، والمجلد المميز يمنح أهلية المزايا المميزة، وقائمة السماح هي التي تُصدرها فعلياً. ثلاثة شروط وتتحقق الثلاثة معاً.",
    detail:
      "الدليل العملي في النص المنشور: بعد التوقيع فقط ظهرت الميزة granted لكن السياق بقي priv_app؛ وبعد الإيداع في priv-app مع القائمة ظهر REBOOT: granted والسياق platform_app. أي اختبار يُعلِن نجاحاً قبل ظهور السطر الثالث كاذب.",
    sourceLabel: "Ignit Group — سلّم الأدراج الستة",
    sourceUrl: "https://ignit.group/blog/what-actually-makes-an-android-app-a-system-app",
    confidence: "متحقق من المصدر",
    sortOrder: 11,
  },
];

type RoadmapSeed = Omit<RoadmapItem, "id">;

export const roadmapSeeds: RoadmapSeed[] = [
  { phase: 0, phaseTitle: "استعادة الأساس", title: "توثيق حالة المشروع ونشر المستودع العام", status: "done", note: "منفذ ومُتحقق في المستودع الأصلي", sortOrder: 1 },
  { phase: 0, phaseTitle: "استعادة الأساس", title: "إصلاح أخطاء الواجهة وتوفير أدوات البناء", status: "done", note: "assembleDebug ناجح عبر أدوات محمولة", sortOrder: 2 },
  { phase: 0, phaseTitle: "استعادة الأساس", title: "ملف schema لقاعدة Room وexportSchema", status: "todo", note: "غير منفَّذ", sortOrder: 3 },
  { phase: 1, phaseTitle: "تطبيق قابل للاختبار", title: "شاشة الإعداد الأولي وإنشاء كلمتي المرور", status: "todo", note: "غير منفَّذ — أول مهمة عملية", sortOrder: 4 },
  { phase: 1, phaseTitle: "تطبيق قابل للاختبار", title: "اختبارات قرار التحقق: عادية/استغاثة/خاطئة", status: "next", note: "منفَّذ جزئياً كاختبار Node.js مكافئ في هذه الجلسة", sortOrder: 5 },
  { phase: 1, phaseTitle: "تطبيق قابل للاختبار", title: "طابور مزامنة وتشفير ملف السجلات", status: "todo", note: "SyncManager هيكل فارغ", sortOrder: 6 },
  { phase: 2, phaseTitle: "الأجهزة الموثوقة", title: "هوية بمفتاح عام واقتران مؤكّد الطرفين", status: "todo", note: "لا يُعتمد على عنوان Bluetooth", sortOrder: 7 },
  { phase: 2, phaseTitle: "الأجهزة الموثوقة", title: "توقيع الرسائل ومنع إعادة الإرسال", status: "todo", note: "غير منفَّذ", sortOrder: 8 },
  { phase: 3, phaseTitle: "البحث والاستجابة", title: "إرسال استغاثة حقيقي عبر SMS أولاً", status: "todo", note: "المسار موجود كهيكل فقط", sortOrder: 9 },
  { phase: 3, phaseTitle: "البحث والاستجابة", title: "تسجيل صوتي مشفر وربطه بالواجهة", status: "todo", note: "غير مشفر حالياً", sortOrder: 10 },
  { phase: 4, phaseTitle: "التكامل مع النظام", title: "نشر priv-app على محاكي قابل للتعديل", status: "next", note: "الخطوة التالية مباشرة — الإجراء موثق ولم يُنفَّذ بعد", sortOrder: 11 },
  { phase: 4, phaseTitle: "التكامل مع النظام", title: "تفعيل Device Owner واختبار إعادة الإقلاع", status: "todo", note: "يحتاج جهاز/محاكي نظيف بلا حسابات", sortOrder: 12 },
  { phase: 4, phaseTitle: "التكامل مع النظام", title: "عزل الشبكة عبر MANAGE_NETWORK_POLICY مع قناة طوارئ", status: "todo", note: "الكود مكتوب في هذه الجلسة، التطبيق يحتاج priv-app", sortOrder: 13 },
  { phase: 4, phaseTitle: "التكامل مع النظام", title: "اعتراض كلمة مرور قفل النظام في LockSettingsService", status: "todo", note: "مسوّدة تصميمية غير مطبَّقة", sortOrder: 14 },
  { phase: 4, phaseTitle: "التكامل مع النظام", title: "سياسة SELinux واختبارات CTS/VTS", status: "todo", note: "قبل اعتبار الصورة صالحة", sortOrder: 15 },
  { phase: 5, phaseTitle: "صورة النظام المخصصة", title: "تحديد فرع AOSP وجهاز مستهدف", status: "todo", note: "شرط سابق لأي بناء", sortOrder: 16 },
  { phase: 5, phaseTitle: "صورة النظام المخصصة", title: "بناء صورة كاملة عبر CI أو ماكينة Linux", status: "todo", note: "مؤجَّل عمداً — 400 غيغا و64 غيغا ذاكرة", sortOrder: 17 },
  { phase: 5, phaseTitle: "صورة النظام المخصصة", title: "اختبار factory reset واستعادة السجلات", status: "todo", note: "التحقق النهائي من البقاء", sortOrder: 18 },
];

type TestSeed = Omit<TestResult, "id" | "ranAt">;

export const testSeeds: TestSeed[] = [
  {
    command: "./gradlew :app:assembleDebug",
    scope: "المستودع الأصلي — 2026-12-31",
    result: "pass",
    note: "BUILD SUCCESSFUL في 3m24s — APK بحجم 38,151,998 بايت",
  },
  {
    command: "./gradlew :app:testDebugUnitTest",
    scope: "المستودع الأصلي — 2026-12-31",
    result: "pass",
    note: "4 اختبارات، 0 فشل (PasswordHashing: deriveKey و generateSalt)",
  },
  {
    command: "./gradlew :app:connectedDebugAndroidTest",
    scope: "المستودع الأصلي",
    result: "not_run",
    note: "لم يُنفَّذ — لا جهاز أو محاكي متاح",
  },
  {
    command: "اختبار قرار كلمتي المرور (Node.js مكافئ)",
    scope: "هذه الجلسة",
    result: "pass",
    note: "PBKDF2-HMAC-SHA256 / 100k / salt 16 بايت + ترتيب الفحص ومقارنة ثابتة الزمن — 9 حالات، 0 فشل",
  },
  {
    command: "نشر priv-app على محاكي + منح المزايا المميزة",
    scope: "هذه الجلسة",
    result: "not_run",
    note: "لا محاكي في بيئة العمل — الإجراء موثق في scripts/deploy-priv-app.sh ولم يُجرَ",
  },
  {
    command: "تطبيق قائمة السماح وسياسة SELinux على شجرة AOSP",
    scope: "هذه الجلسة",
    result: "not_run",
    note: "ملفات جاهزة في مكتبة الملفات الهندسية، غير مطبَّقة على أي شجرة مصدر",
  },
  {
    command: "عزل الشبكة الفعلي مع قناة طوارئ",
    scope: "هذه الجلسة",
    result: "not_run",
    note: "يتطلب priv-app موقّعاً بمفتاح المنصة — الكود مكتوب ولم يُشغَّل",
  },
  {
    command: "اختبار إعادة ضبط المصنع والبقاء",
    scope: "هذه الجلسة",
    result: "not_run",
    note: "يتطلب صورة نظام مبنية مسبقاً",
  },
  {
    command: "./gradlew :app:assembleDebug :app:testDebugUnitTest",
    scope: "جلسة التطوير الفعلي — Android معدّل",
    result: "pass",
    note: "BUILD SUCCESSFUL؛ APK حقيقي + 37 اختبار JVM، 0 فشل (قرار المفتاحين، الموقع، المخاطر، Outbox، AES-GCM)",
  },
  {
    command: "node --experimental-strip-types --test scripts/rescue-engine.test.mjs",
    scope: "محرك مركز العمليات",
    result: "pass",
    note: "8 اختبارات للمسافة والاتجاه وتقييم المخاطر وpayload والتراجع المحدود",
  },
  {
    command: "API integration: signed receiver + valid/tampered ACK",
    scope: "مركز العمليات — تنفيذ فعلي",
    result: "pass",
    note: "ACK صحيح قبلته الحالة acknowledged؛ ACK مزيف رُفض HTTP 403",
  },
  {
    command: "API integration: AES-GCM evidence + full-chain decrypt verification",
    scope: "مركز العمليات — تنفيذ فعلي",
    result: "pass",
    note: "سجل integration.txt: valid=true، وربط SHA-256 محفوظ",
  },
  {
    command: "HTTPS dispatch through public preview gateway",
    scope: "مركز العمليات — بيئة المعاينة",
    result: "fail",
    note: "HTTP 403 من بوابة المعاينة؛ لم يُسجل كتسليم ويحتاج وجهة HTTPS عامة أخرى",
  },
  {
    command: "adb shell am instrument -w -r com.familyrescue.test/androidx.test.runner.AndroidJUnitRunner",
    scope: "AOSP ATD x86 / Android 11 — جهاز افتراضي حقيقي",
    result: "pass",
    note: "OK (6 tests) في 240.085s: Runtime crypto وSQLCipher والموقع والمفتاحان",
  },
  {
    command: "adb disable-verity → reboot → remount → priv-app",
    scope: "اختبار صلاحيات النظام",
    result: "fail",
    note: "disable-verity نجح؛ الجهاز بقي offline فلم يكتمل remount أو منح MANAGE_NETWORK_POLICY",
  },
];

let pending: Promise<void> | null = null;

async function run(): Promise<void> {
  const [{ c: findingCount }] = await db.select({ c: count() }).from(findings);
  if (findingCount === 0) {
    await db.insert(findings).values(findingSeeds).onConflictDoNothing();
    await db.insert(artifacts).values(artifactSeeds).onConflictDoNothing();
    await db.insert(roadmapItems).values(roadmapSeeds).onConflictDoNothing();
    await db.insert(testResults).values(testSeeds).onConflictDoNothing();
  }
}

/** تزرع قاعدة البيانات مرة واحدة عند أول قراءة، وتعيد المحاولة عند الفشل. */
export async function ensureSeeded(): Promise<void> {
  if (!pending) {
    pending = run().catch((error) => {
      pending = null;
      throw error;
    });
  }
  return pending;
}
