# FAMILY RESCUE AI

نظام أمان عائلي واستغاثة وتتبع أجهزة موثوقة على Android.
**المؤلف:** Ben Aissa Islam

**المستودع العام:** https://github.com/ISLAM098753/Family-Rescue-AI

> **ابدأ من هنا (للوكلاء الجدد):**
> 1. اقرأ `docs/MASTER_PROJECT_SPECIFICATION_AR.md` — الفكرة الكاملة والمتطلبات.
> 2. اقرأ `PROJECT_STATE.md` — ما تحقق فعلاً ونقطة الاستئناف.
> 3. اقرأ `ROADMAP.md` — المهام القادمة بالترتيب.
> 4. راجع `TECHNICAL_DECISIONS.md` و`TEST_RESULTS.md` و`CHANGELOG.md`.

## الحالة الحالية

المشروع ليس منتجاً مكتملاً ولا تطبيق نظام. النسخة الحالية هي **APK عادي للتطوير** يُبنى بنجاح (`assembleDebug`).
لم تُجرَ بعد أي تعديلات على Android نفسه أو أي اختبار على جهاز/محاكي.

## ما هو منفذ فعلياً

- هيكل واجهة Jetpack Compose مع صفحات الرئيسية والعائلة والطوارئ والإعدادات.
- تجزئة كلمات المرور بـ PBKDF2-HMAC-SHA256 مع salt عشوائي ومقارنة ثابتة الزمن.
- تخزين تفضيلات مشفرة عبر AndroidX Security (AES256-GCM).
- منطق أولي لكلمة مرور عادية وكلمة مرور استغاثة داخل التطبيق (`DuressPasswordManager`).
- قاعدة Room محلية مشفرة عبر `sqlcipher-android`.
- كيانات وعمليات أولية لأفراد العائلة وسجلات الطوارئ وطابور المزامنة.
- قراءة آخر موقع معروف، بوصلة اختيارية، حالة Bluetooth مع احترام الصلاحيات.
- هيكل خدمة موقع أمامية مع إشعار (لا تحديثات موقع بعد).
- تسجيل صوتي اختياري أولي (غير مشفر بعد).
- سجل تدقيق أولي داخل التفضيلات المشفرة.

## ما لم يُنفذ بعد

- شاشة الإعداد الأولي وشاشة القفل وربطهما بإنشاء كلمتي المرور.
- إرسال استغاثة حقيقي (SMS/إنترنت/Bluetooth).
- اقتران الأجهزة الموثوقة وتوقيع الرسائل.
- مزامنة فعلية.
- تشفير ملفات الصوت.
- الذكاء الاصطناعي وتحليل الأنماط.
- عزل شبكة التطبيقات مع قناة طوارئ، وإخفاء الإشعارات على مستوى النظام.
- Device Owner / Device Admin Receiver.
- أي تعديل على Android أو صورة نظام مخصصة.

## حدود تطبيق Android العادي

لا يستطيع APK عادي ضمان إيقاف الإنترنت لكل التطبيقات، أو إظهار إيقاف وهمي للنظام، أو البقاء بعد إعادة ضبط المصنع. هذه الوظائف تحتاج واحداً أو أكثر من:

- تطبيق `priv-app` مدمج في صورة النظام.
- توقيع النظام وملفات `privapp-permissions` في القسم الصحيح.
- Device Owner / Device Policy Controller.
- خدمة نظام أو تعديل AOSP (خدمات نظام، SELinux، واجهات Binder).

الخطة الخفيفة للانتقال إلى نظام معدل (بدون بناء AOSP كامل) موضحة في القسم 17 من `docs/MASTER_PROJECT_SPECIFICATION_AR.md`.

## الهيكل

```
app/src/main/java/com/familyrescue/
├── audio/       التسجيل الصوتي الاختياري
├── bluetooth/   فحص Bluetooth والصلاحيات
├── data/        Room وكيانات السجلات
├── emergency/   مسار الطوارئ الأولي
├── location/    الموقع والبوصلة والخدمة الأمامية
├── security/    كلمات المرور والتشفير وسجل التدقيق
├── sync/        نقطة بداية لطابور المزامنة
└── ui/          واجهة Compose والتنقل
```

## متطلبات البناء

- JDK 17 (مطلوب لـ Android Gradle Plugin 8.2).
- Android SDK Platform 34 وBuild Tools 34.0.0.
- Gradle Wrapper موجود في المستودع (Gradle 8.2). لا تحتاج تنصيب Gradle منفصل.
- Kotlin 1.9.22 وCompose Compiler 1.5.9 (مثبتة في المشروع).
- أنشئ ملف `local.properties` محلياً (غير متابع في Git) يحتوي مسار SDK لديك:

```properties
sdk.dir=C:/path/to/Android/Sdk
```

ثم شغّل:

```text
gradlew.bat :app:assembleDebug
gradlew.bat :app:testDebugUnitTest
```

## التحقق الحالي

- `assembleDebug`: **BUILD SUCCESSFUL** — APK: `app/build/outputs/apk/debug/app-debug.apk`.
- `testDebugUnitTest`: **BUILD SUCCESSFUL** لكن `NO-SOURCE` (لا اختبارات JVM).
- `connectedDebugAndroidTest`: لم يُنفذ (لا جهاز/محاكي).
- التفاصيل في `TEST_RESULTS.md`.

## AOSP

لا يبدأ تنزيل AOSP على حاسوب Windows محدود قبل تحديد جهاز مستهدف ومسار أقصر. وثائق AOSP تتطلب Linux 64-bit ومساحة كبيرة وذاكرة كبيرة للبناء الكامل. المسار العملي: تطوير APK، ثم محاكي قابل للتعديل (`-writable-system` + `priv-app` + Device Owner)، ثم تعديل مكونات نظام محددة عند الحاجة.

## ملفات الاستمرار

- `docs/MASTER_PROJECT_SPECIFICATION_AR.md` — وثيقة الفكرة والمتطلبات الجامعة.
- `PROJECT_STATE.md` — الحالة ونقطة الاستئناف.
- `ROADMAP.md` — المراحل والمهام.
- `TECHNICAL_DECISIONS.md` — القرارات والمراجع الرسمية.
- `CHANGELOG.md` — التغييرات والتحقق.
- `TEST_RESULTS.md` — نتائج البناء والاختبار.

## الترخيص

مخصص للاستخدام العائلي والأمني الشخصي. لم يُحدد ترخيص مفتوح المصدر بعد.
