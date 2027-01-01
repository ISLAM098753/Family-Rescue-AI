# حالة مشروع FAMILY RESCUE AI

آخر تحديث: 2026-12-31 (الجلسة 2: التوثيق الجامع وتجهيز المستودع العام)

## موقع النسخة المعتمدة

`C:/Users/FBI/Documents/My Workspace/Family Rescue AI`

لم تظهر نسخة أخرى أكثر اكتمالاً في مجلدات المستخدم. مساحة Freebuff المتصلة كانت فارغة من كود المشروع.

## ما وجدته

- مشروع Android/Kotlin باسم `family-rescue-ai`.
- تطبيق Compose بسيط مع شاشات رئيسية وأفراد العائلة والطوارئ والإعدادات.
- نماذج Room لأفراد العائلة وسجلات الطوارئ وطابور المزامنة.
- مكونات أولية للموقع والبوصلة والبلوتوث والتسجيل الصوتي.
- تخزين كلمات المرور وسجل التدقيق عبر `EncryptedSharedPreferences`.
- مدير كلمة مرور استغاثة أولي.
- لا توجد Git history في المجلد.
- مجلدات `docs` و`tests` و`backups` كانت فارغة.
- لم يوجد Gradle wrapper أو Java أو Android SDK أو ADB في المسارات المفحوصة.

## التغييرات المنفذة في هذه الجلسة

- إزالة `NavigationController` غير المكتمل واستعمال `NavHostController` القياسي.
- إصلاح استدعاءات Compose للأيقونات و`TopAppBar`.
- إضافة اعتماد الأيقونات والتشفير وcoroutines مع Google Play Services.
- تصحيح مدير التفضيلات المشفرة ليستخدم `SharedPreferences` العامة و`MasterKey` المدعوم.
- إضافة مفتاح عشوائي ثابت لقاعدة البيانات داخل التفضيلات المشفرة.
- ربط Room بـ SQLCipher عبر `SupportOpenHelperFactory` من الحزمة الحديثة.
- إضافة DAOs لسجلات الطوارئ والمزامنة.
- منع الحذف التلقائي لقاعدة البيانات عند تغير المخطط.
- تضييق مسارات `FileProvider`.
- جعل خدمة الموقع خدمة أمامية مع إشعار وقناة.
- جعل البوصلة والبلوتوث والموقع آمنة عند غياب المستشعر أو الصلاحية.
- إصلاح مسار التسجيل الصوتي وتحرير `MediaRecorder`.
- إزالة تعريف الثيم المكرر.
- إضافة اختبار Android لكلمات المرور في `app/src/androidTest`.
- إضافة هذه الملفات: `PROJECT_STATE.md` و`ROADMAP.md` و`TECHNICAL_DECISIONS.md` و`CHANGELOG.md`.

## نتيجة التحقق

- فحص نصي للمراجع الواضحة: لا توجد بقايا `TODO()` في التنقل، ولا `topBarColors`، ولا `compose.material3.Icons`، ولا مرجع `mipmap` غير موجود.
- لم ينفذ بناء Gradle بعد لأن Java وGradle وAndroid SDK غير متاحة في البيئة الحالية.
- لم يختبر التطبيق على محاكي أو جهاز حقيقي.
- لم ينفذ اختبار Android المضاف لأن SDK ومحاكي Android غير متاحين.
- لم تنفذ مزامنة حقيقية أو نظام AOSP أو قنوات طوارئ.

## قيود مهمة

هذا المشروع ما زال نموذج تطبيق عادي. لا يجوز وصفه كتطبيق نظام أو كحل حماية مكتمل.

- كلمة مرور الاستغاثة تعمل داخل التطبيق فقط.
- قطع اتصال التطبيقات العادية مع إبقاء قناة طوارئ لا يمكن ضمانه من تطبيق عادي.
- التثبيت بعد إعادة ضبط المصنع يتطلب إدخال التطبيق في صورة النظام.
- الصلاحيات المميزة تتطلب `priv-app` وتوقيع النظام وملفات `privapp-permissions` المناسبة.
- التحكم الكامل بالجهاز يتطلب مسار Device Owner أو تعديلات AOSP وخدمات نظام.
- التسجيل الصوتي والموقع في الخلفية يخضعان لصلاحيات Android وقيود foreground service.

## ما تم في الجلسة الحالية (2026-12-31)

### أدوات البناء المحمولة (within project, no global Windows changes)
- JDK 17 (Eclipse Adoptium Temurin 17.0.21.1+2) → `tools/jdk/jdk-17.0.21.1+2` (تم التحقق بـ SHA256 و `java -version`).
- Gradle 8.2 → `tools/gradle/gradle-8.2` (تم التحقق بـ `gradle --version`).
- Android Command-line Tools + SDK API 34 + Build Tools 34.0.0 → `tools/android-sdk` (التراخيص قبلت عبر `sdkmanager --licenses`).
- Gradle Wrapper الإصدار 8.2 أُنشئ: `gradlew`, `gradlew.bat`, `gradle/wrapper/gradle-wrapper.jar`, `gradle/wrapper/gradle-wrapper.properties`.
- `gradle.properties`: أُضيفت `android.useAndroidX=true` و `org.gradle.jvmargs=-Xmx2048m -XX:MaxMetaspaceSize=512m`.
- `local.properties`: `sdk.dir` يشير إلى `tools/android-sdk` داخل المشروع (مستبعدة من Git عبر `.gitignore`).
- متغيرات البيئة جلسة العمل فقط: `JAVA_HOME`، `ANDROID_HOME`، `PATH` تُضاف عند كل أمر بناء.

### إصلاحات البناء المنفذة (بالتتابع)
1. إزالة `buildscript`/`allprojects` من `build.gradle.kts` (النقل إلى `settings.gradle.kts`) لحل تعارض المخازن (`FAIL_ON_PROJECT_REPOS`).
2. تفعيل `android.useAndroidX=true` (خطأ: property is not enabled).
3. إزالة `androidx.biometric:biometric-ktx:1.2.0` (غير موجودة في المستودعات وغير مستخدمة في الكود).
4. خفض `net.zetetic:sqlcipher-android` من `4.22.0` إلى `4.6.0@aar` لأن الإصدار 4.22.0 يشترط compileSdk 36 بينما AGP 8.2 يدعم حتى 34.
5. إضافة `resolutionStrategy` لتوحيد كل أصناف `kotlin-stdlib` على الإصدار `1.9.22` (تبعية غير مباشرة كانت تجلب `2.1.0` وتسبب فشل `kapt`).
6. إزالة `androidx.sqlite:sqlite:2.7.0` الصريح (بيانات وصف Kotlin 2.1.0 غير متوافقة مع المكوّن 1.9.22؛ يُجلب بشكل غير متقاطع بإصدار متوافق من SQLCipher وRoom).
7. إضافة `@file:OptIn(ExperimentalMaterial3Api::class)` لشاشات `HomeScreen`, `FamilyScreen`, `SettingsScreen`, `EmergencyScreen` (واجهات Material التجريبية تُعامل كأخطاء).
8. إزالة `navigationIcon` (`ArrowBack`) من `TopAppBar` في `FamilyScreen`, `SettingsScreen`, `EmergencyScreen` لأن الأيقونة غير موجودة في حزمة `material-icons-extended` المستخدمة.

### نتيجة البناء والاختبار (تم التحقق)
- الأمر: `./gradlew :app:assembleDebug` مع `JAVA_HOME` و`ANDROID_HOME` مضافة لـ PATH ضمن جلسة العمل.
- النتيجة: **BUILD SUCCESSFUL** في 3 دقيقة 24 ثانية (39 مهمة، 11 نُفذت، 28 مكمّلة منcache).
- مسار APK: `C:/Users/FBI/Documents/My Workspace/Family Rescue AI/app/build/outputs/apk/debug/app-debug.apk` (38,151,998 بايت، ملف APK صالح).
- `./gradlew :app:testDebugUnitTest`: **BUILD SUCCESSFUL** (لا توجد مصادر اختبار unit → `NO-SOURCE`).
- `connectedDebugAndroidTest`: لم يُنفذ لعدم توفر جهاز/محاكي Android.
- تحذيرات بناء فقط (وسائط مهجورة مثل `MediaRecorder()`، `stopForeground(Boolean)`، معاملات غير مستخدمة) — لا تؤثر على النجاح.

### ملفات جديدة ومعدلة (glière تتبع Git)
- معدل: `app/build.gradle.kts`، `build.gradle.kts`، `app/src/main/java/com/familyrescue/ui/screen/{FamilyScreen,HomeScreen,SettingsScreen,EmergencyScreen}.kt`.
- جديد: `gradle.properties`، `gradle/wrapper/`، `gradlew`، `gradlew.bat`.
- توثيق محدث: `PROJECT_STATE.md`، `CHANGELOG.md`، `.gitignore`.
- غير متبع/غير ملتزم (بتصميم): `tools/`، `*.bak.*`، `*.log`، `*.hprof`، `local.properties`، `*.apk`.

### قيود مهمة
- هذا المشروع نموذج تطبيق عادي، ليس تطبيق نظام ولا حل حماية مكتمل.
- كلمة المرور للاستغاثة تعمل داخل التطبيق فقط.
- الصلاحيات المميزة تتطلب `priv-app` وتوقيع النظام.
- لا يوجد اختبار على جهاز/محاكي حقيقي (لا Android SDK emulator متاح).

## الجلسة 2 (2026-12-31): التوثيق الجامع وتجهيز المستودع العام

### ما أُضيف
- `docs/MASTER_PROJECT_SPECIFICATION_AR.md`: وثيقة الفكرة الكاملة (المؤلف Ben Aissa Islam) بجميع الأقسام، مع جدول حالة التنفيذ الفعلية وخطة الانتقال الخفيفة إلى نظام معدل.
- `TEST_RESULTS.md`: سجل نتائج البناء والاختبار وما لم يُنفذ، وفحص الأسرار قبل النشر.
- `README.md`: أُعيد تنظيمه ليبدأ من هنا، وتصحيح المعلومات القديمة (Wrapper والأدوات والبناء الناجح).
- `TECHNICAL_DECISIONS.md`: إضافة ADR-007 (مسار الانتقال إلى نظام Android معدل) وADR-008 (نظافة المستودع العام).
- `ROADMAP.md`: تحديث حالة المهام المنجزة.

### فحص الأسرار
- لا مفاتيح API أو كلمات مرور أو شهادات أو بيانات شخصية في الملفات المتابعة.
- `tools/` و`*.log` و`*.hprof` و`*.bak.*` و`*.apk` و`local.properties` مستبعدة من Git.

### حالة النشر
- تم إنشاء المستودع العام: https://github.com/ISLAM098753/Family-Rescue-AI
- الفرع `master` مدفوع بكل السجل (`ccb2690`, `26dec40`, `91cafa0`).
- تم فتح رابط المستودع وملف `docs/MASTER_PROJECT_SPECIFICATION_AR.md` دون تسجيل دخول: المستودع عام والملفات ظاهرة.
- الأدوات المحمولة `tools/` والملفات المحلية (سجلات، `.hprof`، نسخ `.bak`، APK، `local.properties`) مستبعدة من Git ولم تُرفع.

## نقطة الاستئناف التالية

1. ~~رفع المستودع إلى GitHub~~ — تم.
2. تشغيل محاكي Android 34 قابل للتعديل (`-writable-system`) وتثبيت التطبيق كـ `priv-app` موقّع بمفتاح اختبار المنصة + `privapp-permissions`.
3. إضافة `DeviceAdminReceiver` وتفعيل Device Owner عبر `dpm set-device-owner`، ثم اختبار إعادة ضبط المصنع.
4. إضافة شاشة الإعداد الأولي وشاشة القفل وربطهما بـ `DuressPasswordManager`، واختبار قرار كلمة عادية/استغاثة/خاطئة.
5. إضافة اختبارات JVM لحساب كلمات المرور والقرار (بدون Android).
6. تنفيذ إرسال استغاثة حقيقي (SMS أولاً) وتوثيق ما تم اختباره.
7. تصميم بروتوكول الأجهزة الموثوقة (مفاتيح عامة، تدوير، موافقة).

## الجلسة 4 (2027-01-01): التنفيذ الفعلي لنواة الإنقاذ

- أصبح الإعداد والقفل والاستغاثة اليدوية والموقع الحي والطابور وجهات الاتصال والأدلة كوداً منفذاً داخل APK.
- أصبحت `PasswordHashing` قابلة لاختبار JVM كاملاً، وأضيفت GeoEngine وRiskAssessmentEngine وSosProtocol وEvidenceChain.
- Room v2 مع migration صريحة لحقول النقل والتوقيع وإعادة المحاولة.
- APK الناتج 38,297,831 بايت، SHA-256: `fef4fc95763ae2cb42d081c2a98925aac06413ec782e7282c86bb01e00663a04`.
- 37 اختبار JVM ناجحة. التفاصيل والمصادر وما لم يُنفذ في `IMPLEMENTATION_LOG_AR.md`.
- لا يزال غير مختبر: الجهاز/المحاكي، SMS وGPS الفعليان، Nearby، RTT/UWB، priv-app، Device Owner، AOSP وFactory Reset.
- نقطة الاستئناف: اختبار instrumentation على محاكي، ثم pairing موثوق قبل Nearby.
