# نتائج الاختبار والتحقق — Family Rescue AI

آخر تحديث: 2026-12-31

> القاعدة: يُسجَّل هنا كل بناء واختبار وتجربة. الشيء غير المنفذ يُكتب صراحة "لم يُنفذ".

## 1. بيئة البناء المحمولة (داخل المشروع)

| العنصر | التفاصيل | التحقق |
|---|---|---|
| JDK | Eclipse Adoptium Temurin 17.0.21.1+2 → `tools/jdk/` | SHA256 + `java -version` |
| Gradle | 8.2 → `tools/gradle/gradle-8.2` + Gradle Wrapper 8.2 | `gradle --version` |
| Android SDK | Command-line Tools + `platforms;android-34` + `build-tools;34.0.0` → `tools/android-sdk` | `sdkmanager` |

## 2. نتائج البناء والاختبار

| # | الأمر | النتيجة | ملاحظة |
|---|---|---|---|
| 1 | `./gradlew :app:assembleDebug` | **BUILD SUCCESSFUL** (3m 24s) | APK: `app/build/outputs/apk/debug/app-debug.apk` (38,151,998 بايت) — سجل في `assemble12.log` (محلي غير مرفوع) |
| 2 | `./gradlew :app:testDebugUnitTest` | **BUILD SUCCESSFUL** — 4 اختبارات، 0 فشل، 0 خطأ | `PasswordHashingTest` (deriveKey وgenerateSalt) — `test-unit.log` (محلي غير مرفوع) |
| 3 | `./gradlew :app:connectedDebugAndroidTest` | **لم يُنفذ** | لا يوجد جهاز/محاكي Android متاح في الجلسة |

### إصلاحات فشل البناء التي سُجلت أثناء التطوير

| السجل | الخطأ | الإصلاح |
|---|---|---|
| assemble4.log | `sqlcipher-android:4.22.0` يشترط compileSdk 36 | خفض إلى `4.6.0@aar` |
| assemble8.log | kotlin-stdlib 2.1.0 metadata غير متوافق مع Kotlin 1.9.22 (فشل kapt) | `resolutionStrategy` لتثبيت 1.9.22 |
| assemble9.log | `androidx.sqlite:sqlite:2.7.0` metadata 2.1.0 | إزالة الاعتماد الصريح (يُجلب تلقائياً بإصدار متوافق) |
| assemble10/11.log | أخطاء Compose: `@OptIn(ExperimentalMaterial3Api)` وأيقونة `ArrowBack` غير موجودة | إضافة OptIn وإزالة أيقونة الرجوع |

## 3. اختبار السلوك على جهاز/محاكي

| الاختبار | النتيجة |
|---|---|
| تشغيل التطبيق على محاكي | لم يُنفذ |
| اختبار كلمات المرور (androidTest) | لم يُنفذ |
| اختبار `PasswordHashing.verifyPassword` و`hashPassword` | لم يُنفذ (يستخدمان `android.util.Base64` فلا يعملان في اختبار JVM بدون إطار Android) |
| اختبار Device Owner / priv-app | لم يُنفذ |
| اختبار إعادة ضبط المصنع | لم يُنفذ |
| اختبار إرسال الاستغاثة | لم يُنفذ (لا يوجد إرسال فعلي في الكود) |

## 4. المستودع العام (2026-12-31)

- الرابط: https://github.com/ISLAM098753/Family-Rescue-AI
- الحالة: Public — تم فتح صفحة المستودع وملف `docs/MASTER_PROJECT_SPECIFICATION_AR.md` دون تسجيل دخول، وظهرت الملفات و3 commits.
- الفرع الافتراضي: `master`، آخر commit مدفوع: `91cafa0` ثم إضافات الجلسة 3.
- فحص بعد الدفع: لا أثر لأي توكن في ملفات المشروع ولا في `.git`.

## 5. فحص الأسرار قبل النشر (2026-12-31)

- فحص `git grep` عن أنماط: `api_key`, `secret`, `password=`, `token`, مفاتيح خاصة `BEGIN ... PRIVATE KEY`, مفاتيح Google/`ghp_`/`sk-`/`xox*`.
- النتيجة: لا توجد مفاتيح أو كلمات مرور حقيقية في الملفات المتابعة. ما ظهر هو أسماء دوال/استيرادات فقط (`SecretKeyFactory` في `PasswordHashing.kt`).
- لا توجد عناوين بريد أو أرقام هواتف حقيقية في الكود.
- `local.properties` غير متابع (يحتوي مسار SDK المحلي فقط).
- `tools/` (الأدوات المحمولة)، `*.log`، `*.hprof`، `*.bak.*`، `*.apk` مستبعدة عبر `.gitignore`.
