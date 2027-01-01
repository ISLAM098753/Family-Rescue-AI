# سجل التغييرات

## 2027-01-01 — دمج تحديثات Arena.ai في المستودع الأصلي

- دُمجت حزمة `family-rescue-ai-engineering` (المبنية على commit `9bac1dc`) في المستودع الأصلي على فرع `arena-integration` ثم في `master`.
- Android: كل الملفات الجديدة والمعدلة من Arena (نواة الإنقاذ، الإعداد/القفل، الموقع، المخاطر، الأدلة، Outbox/SMS، Room v2، اختبارات androidTest) مع الحفاظ على أدوات البناء المحلية و`local.properties`.
- أُضيف دفتر العمليات الهندسي (Next.js + Drizzle) وملفات `docs/aosp` و`docs/evidence` وتقارير Arena و`scripts/`.
- لم تُرفع `.tools/` ولا `.data/` ولا `local.properties` ولا أي نسخة `.bak` أو APK.
- التحقق بعد الدمج: `:app:assembleDebug` و`:app:assembleDebugAndroidTest` و`:app:testDebugUnitTest` = **BUILD SUCCESSFUL**، 37 اختبار JVM بلا فشل.
- لم يُشغَّل اختبار على جهاز/محاكي في هذه الجلسة.

## 2027-01-01 — تنفيذ نواة الإنقاذ والاستغاثة والاختبار الفعلي

- إعداد أول وشاشة قفل فعلية بكلمتين، قرار JVM آمن للسجلات التالفة، وقفل المحاولات.
- GeoEngine للمسافة والاتجاه والدمج مع هامش خطأ وثقة؛ تحديثات موقع حقيقية وحفظ آخر موقع.
- خط أساس متكيف ومحرك مؤشرات مخاطر قابل للتفسير، مربوط بالموقع، دون إرسال تلقائي.
- رسائل SOS موقعة، Outbox بتراجع محدود، SMS بتقارير إرسال/تسليم، وHTTPS بإثبات استلام.
- Room migration 1→2 دون حذف البيانات، واجهة جهات موثوقة، DeviceAdminReceiver بأقل سياسات.
- AES-256-GCM وسلسلة أدلة SHA-256 مع اختبارات العبث والحذف والترتيب والمفتاح الخاطئ.
- فحص قدرات Wi-Fi RTT/UWB/BLE دون توليد قراءات وهمية.
- **التحقق:** `assembleDebug` ناجح و37 اختبار JVM بلا فشل. لم يُختبر جهاز/محاكي أو SMS/GPS حقيقي.
- إصلاح اكتشفه الاختبار: أول إعادة إرسال كانت فورية وأصبحت بعد 15 ثانية.

## 2026-12-31 — النشر على GitHub وإضافة اختبارات JVM لكلمات المرور (الجلسة 3)

### أُضيف
- المستودع العام: https://github.com/ISLAM098753/Family-Rescue-AI (فرع `master`، ثلاث commits).
- `app/src/test/java/com/familyrescue/security/PasswordHashingTest.kt` — اختبارات JVM لـ `PasswordHashing.deriveKey` و`generateSalt` (ثبات النتيجة، اختلاف الملح، اختلاف كلمة المرور).

### حُدِّث
- `README.md` — إضافة رابط المستودع العام.
- `PROJECT_STATE.md` — توثيق حالة النشر ونقطة الاستئناف.
- `TEST_RESULTS.md` — نتيجة اختبارات JVM والتحقق من المستودع العام.

### التحقق
- `./gradlew :app:testDebugUnitTest` — النتيجة مسجلة في `TEST_RESULTS.md`.
- لم تُبنَ APK جديدة ولم يُختبر التطبيق على جهاز أو محاكي.

## 2026-12-31 — وثيقة المواصفات الجامعة وتجهيز المستودع العام (الجلسة 2)

### أُضيف
- `docs/MASTER_PROJECT_SPECIFICATION_AR.md` — مواصفات المشروع الكاملة باسم المؤلف Ben Aissa Islam، مع حالة التنفيذ الفعلية وخطة الانتقال إلى نظام Android معدل.
- `TEST_RESULTS.md` — سجل نتائج البناء والاختبار وما لم يُنفذ، ونتيجة فحص الأسرار.

### حُدِّث
- `README.md` — بدء سريع للوكلاء الجدد، تصحيح حالة البناء (Wrapper وSDK ونجاح assembleDebug).
- `PROJECT_STATE.md` — حالة الجلسة 2 ونقطة الاستئناف المحدثة.
- `ROADMAP.md` — تحديث المهام المنجزة وإضافة التحقق من مسار النظام المعدل.
- `TECHNICAL_DECISIONS.md` — ADR-007 (مسار التصاعد الخفيف)، ADR-008 (نظافة المستودع العام).

### التحقق
- فحص أسرار في الملفات المتابعة: لا مفاتيح ولا كلمات مرور ولا بيانات شخصية.
- لم يُبنَ المشروع من جديد في هذه الجلسة (لا تغيير في الكود في هذه الجلسة).
- رفع GitHub: لم يُنفذ لعدم توفر اعتماد GitHub على الجهاز (لا gh CLI ولا token ولا حساب متصل).

## 2026-12-31 — تثبيت أدوات البناء المحمولة ونجاح assembleDebug

### أدوات البناء (داخل المشروع، مصادر رسمية فقط مع التحقق SHA256)
- JDK 17 (Adoptium Temurin 17.0.21.1+2) → `tools/jdk/jdk-17.0.21.1+2`.
- Gradle 8.2 → `tools/gradle/gradle-8.2`.
- Android SDK API 34 + Build Tools 34.0.0 → `tools/android-sdk` (التراخيص قبلت).
- Gradle Wrapper 8.2 (`gradlew`, `gradlew.bat`, `gradle/wrapper/*`).

### تعديلات البناء
- إزالة تبعية `androidx.biometric:biometric-ktx:1.2.0` (غير موجودة/غير مستخدمة).
- خفض `net.zetetic:sqlcipher-android` من `4.22.0` إلى `4.6.0@aar` (الإصدار 4.22.0 يشترط compileSdk 36 غير مدعوم من AGP 8.2/المستوى 34).
- إضافة `resolutionStrategy` لتوحيد `kotlin-stdlib` على `1.9.22` (إصلاح فشل `kapt` بسبب Metadata 2.1.0).
- إزالة `androidx.sqlite:sqlite:2.7.0` الصريح (Non-compatible Kotlin metadata 2.1.0).
- إضافة `org.gradle.jvmargs=-Xmx2048m` لتجنب نفاد ذاكرة JVM أثناء البناء.
- إضافة `@file:OptIn(ExperimentalMaterial3Api::class)` لشاشات Compose الأربع.
- إزالة `navigationIcon` (`ArrowBack`) من `TopAppBar` في ثلاث شاشات (الأيقونة غير موجودة في الحزمة المستخدمة).

### نتيجة التحقق
- `./gradlew :app:assembleDebug`: **BUILD SUCCESSFUL**.
- APK: `app/build/outputs/apk/debug/app-debug.apk` (38,151,998 بايت، APK صالح).
- `./gradlew :app:testDebugUnitTest`: **BUILD SUCCESSFUL** (`NO-SOURCE` — لا مصادر اختبار unit).
- لم يُنفذ `connectedDebugAndroidTest` (لا جهاز/محاكي متاح).

## 2026-12-30 — استعادة وتحسين الأساس

- اكتشاف النسخة الحقيقية في `C:/Users/FBI/Documents/My Workspace/Family Rescue AI`.
- توثيق أن النسخة ليست مستودع Git ولا تحتوي على اختبارات أو نسخ احتياطية فعلية.
- استبدال وحدة التنقل المخصصة غير المكتملة بـ `NavHostController` القياسي.
- إصلاح استدعاءات Compose للأيقونات و`TopAppBar`.
- إضافة اعتماد Compose icons وAndroidX Security وcoroutines Tasks.
- تصحيح مدير التفضيلات المشفرة.
- إضافة مفتاح قاعدة بيانات عشوائي محفوظ في التفضيلات المشفرة.
- تحديث SQLCipher إلى `sqlcipher-android` الحديث وربطه بـ Room عبر `SupportOpenHelperFactory`.
- منع الحذف التلقائي عند تغير المخطط.
- إضافة DAOs للطوارئ والمزامنة.
- جعل خدمة الموقع خدمة أمامية مع إشعار.
- جعل مدير الموقع والبوصلة والبلوتوث يتحملون غياب الصلاحية أو العتاد.
- إصلاح تسجيل الصوت وإرجاع مسار الملف.
- تضييق `FileProvider` وإزالة المسار الخارجي العام.
- إضافة اختبار Android لكلمات المرور.
- إضافة `PROJECT_STATE.md` و`ROADMAP.md` و`TECHNICAL_DECISIONS.md`.

## التحقق

- فحص نصي للمراجع الواضحة نفذ في هذه الجلسة.
- لم ينفذ build Android لأن أدوات البناء غير متاحة في البيئة الحالية.
- لم ينفذ اختبار على محاكي أو جهاز حقيقي.
