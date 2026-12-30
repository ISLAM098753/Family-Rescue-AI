# القرارات الهندسية

## ADR-001: التطبيق العادي هو نقطة البداية

**القرار:** نحتفظ بتطبيق Android عادي قابل للاختبار قبل أي تكامل AOSP.

**السبب:** Android يفرض صلاحيات وقت التشغيل وقيود الخدمات الأمامية والخلفية. لا يصح بناء التصميم على صلاحيات لا يملكها APK عادي.

## ADR-002: لا نعد بعزل الشبكة عبر كلمة الاستغاثة في APK عادي

**القرار:** وضع الاستغاثة في النسخة الحالية يسجل الحالة ويبدأ مسار الطوارئ داخل التطبيق فقط.

**السبب:** إيقاف الشبكة للتطبيقات الأخرى مع إبقاء قناة موثوقة يتطلب تحكماً نظامياً أو Device Owner أو VPN/خدمة نظام مصممة بعناية. زر أو واجهة تطبيق لا تكفي.

## ADR-003: متطلبات AOSP موثقة قبل التنفيذ

المراجع الرسمية التي تمت مراجعتها في 2026-12-30:

- Android foreground services: خدمة الموقع تحتاج `FOREGROUND_SERVICE_LOCATION` و`ACCESS_COARSE_LOCATION` أو `ACCESS_FINE_LOCATION`، كما أن الموقع في الخلفية يخضع لقيود while-in-use.
  https://developer.android.com/develop/background-work/services/fgs/service-types#location
- AOSP privileged permission allowlist: تطبيق `priv-app` يحتاج allowlist في `/etc/permissions` على نفس القسم، وعدم معالجة الصلاحيات المميزة قد يمنع إقلاع الجهاز.
  https://source.android.com/docs/core/permissions/perms-allowlist
- AOSP build requirements: البناء الكامل يحتاج Linux 64-bit، نحو 400 GB مساحة، و64 GB RAM كحد أدنى حسب وثيقة AOSP الحالية.
  https://source.android.com/docs/setup/start/requirements
- Device owner / dedicated devices: التحكم المخصص يعتمد على إدارة جهاز كامل وDPC أو تطبيق home مخصص، ويمكن الاختبار عبر ADB بعد factory reset.
  https://developer.android.com/work/dpc/dedicated-devices
- Android permission protection levels: `signature` و`signature|privileged` ليستا صلاحيات تطبيق عادي.
  https://developer.android.com/guide/topics/manifest/permission-element#plevel

## ADR-004: تشفير قاعدة البيانات محلياً

**القرار:** استخدام الحزمة الحديثة `sqlcipher-android` عبر Room `SupportOpenHelperFactory` مع مفتاح عشوائي محفوظ في `EncryptedSharedPreferences`.

**السبب:** سجلات الطوارئ لا يجب أن تعتمد على SQLite نصي أو على علم `encrypted` فقط. يجب لاحقاً توثيق إدارة المفتاح والنسخ الاحتياطي والاستعادة.

**حدود القرار:** الاعتماد الحالي يحتاج build فعلي للتحقق من توافق إصدار SQLCipher مع Room وAndroid Gradle Plugin. قرأت تعليمات المشروع الرسمي، لكن لم يثبت التكامل محلياً بعد لغياب أدوات Android.

## ADR-005: هوية الجهاز لا تعتمد على Bluetooth address

**القرار:** عنوان Bluetooth ليس هوية موثوقة. مسار الأجهزة الموثوقة القادم سيستخدم مفاتيح عامة واقتراناً مؤكداً.

**السبب:** العنوان قد يكون محجوباً أو متغيراً، والصلاحيات الحديثة حساسة.

## ADR-006: لا بناء كامل لـ AOSP على هذه البيئة

**القرار:** لا نبدأ تنزيل AOSP الآن.

**السبب:** الفحص لم يجد Java أو SDK أو Gradle، ووثيقة AOSP تطلب Linux 64-bit وموارد كبيرة. البديل العملي هو تطوير APK واختباره على جهاز/محاكي، ثم استخدام Linux قوي أو CI لبناء صورة AOSP عند تثبيت هدف عتادي محدد.
