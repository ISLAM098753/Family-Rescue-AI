# تقرير التطوير الفعلي — FAMILY RESCUE AI

> **تحديث لاحق يتفوق على حالة «لم يُشغّل» أدناه:** أقلع AOSP ATD فعلاً ونجحت 6 اختبارات Android Runtime عبر `am instrument`. لم يكتمل priv-app بعد offline اللاحق لـdisable-verity. راجع `CURRENT_STATUS_AUDIT_AR.md` و`evidence/`.

**التاريخ:** 2027-01-01  
**النطاق:** استئناف مستودع Android الأصلي + بناء مركز عمليات Fullstack حقيقي  
**قاعدة التقرير:** كل نتيجة أدناه إما نُفذت وقيس دليلها، أو مكتوب صراحة أنها لم تُنفذ.

---

## 1. ما نُفّذ في مشروع Android الأصلي

استُنسخ المستودع إلى `android/` ولم تُستبدل بنيته. أضيفت الوحدات التالية إلى الكود القابل للبناء:

### 1.1 المفتاحان والإعداد والقفل
- `security/Base64Codec.kt`: Base64 صافٍ متوافق مع التخزين السابق ويعمل على JVM، بدلاً من الاعتماد الذي منع اختبار `verifyPassword` خارج Android.
- `security/PasswordHashing.kt`: PBKDF2-HMAC-SHA256، 100,000 تكرار، ملح 16 بايت، مفتاح 256 بت، مقارنة `MessageDigest.isEqual`. السجل التالف يُرفض دون انهيار.
- `security/UnlockPolicy.kt`: قرار عادي/استغاثة/رفض، فحص الاستغاثة أولاً، و`AttemptGate` بخمس محاولات وقفل 30 ثانية.
- `ui/AccessGate.kt`: إعداد أول فعلي بكلمتين وتأكيدهما ومنع تطابقهما، ثم شاشة قفل فعلية. فتح الاستغاثة ينتقل إلى نفس الواجهة ولا يعرض رسالة تكشفه.
- `ui/MainActivity.kt`: ربط بوابة الوصول بالتطبيق بدلاً من فتح الشاشات مباشرة.

### 1.2 الموقع والاتجاه والمخاطر
- `location/GeoEngine.kt`: Haversine، الزاوية الاتجاهية، ثمانية اتجاهات عربية، دمج عينات موزون بالدقة والمصدر والحداثة، نصف قطر خطأ صريح وثقة لا تصل إلى 100%.
- `location/LastLocationStore.kt`: حفظ الإحداثيات والدقة والمصدر والوقت داخل التفضيلات المشفرة.
- `location/EmergencyLocationService.kt`: تحديثات Fused حقيقية كل 15 ثانية/10 أمتار، آخر موقع معروف، فحص الصلاحية، وإزالة callback عند الإيقاف.
- `ai/RiskAssessmentEngine.kt`: خط أساس شخصي EWMA يتعلم من السرعة، ومؤشرات قابلة للتفسير للسرعة والانحراف وانقطاع الاتصال والثبات ومحاولات الفتح. الدقة الرديئة تخفض النتيجة والثقة.
- `ai/RiskMonitor.kt`: ربط المحرك بمواقع GPS الفعلية. غياب سرعة GPS لا يُفسَّر كسكون. النتيجة تُحفظ وتُدقق، **ولا ترسل استغاثة تلقائياً**.
- `location/IndoorPositioningCapabilities.kt`: فحص عتاد Wi-Fi RTT وUWB وBLE وتوفر RTT لحظياً، مع منع ادعاء وجود مراسٍ أو خريطة مبنى.

### 1.3 الاستغاثة والإرسال
- `emergency/SosProtocol.kt`: رسالة ذات `id` و`incidentId` و`nonce` وطابع زمني وموقع ودقة، payload قانوني ثابت، HMAC-SHA256، إثبات استلام موقّع، وحالات `QUEUED/SENDING/SENT/ACKNOWLEDGED/FAILED/EXPIRED`.
- `emergency/OutboxPolicy.kt`: تراجع 15 ثانية ثم دقيقة ثم 5/15/60 دقيقة، وحد أقصى 12 محاولة. قبول قناة النقل لا يساوي إثبات الاستلام.
- `emergency/EmergencyOutbox.kt`: نسخة محلية محفوظة أولاً، ثم رسالة مستقلة لكل رقم موثوق وكل وجهة HTTPS.
- `emergency/SmsEmergencyTransport.kt`: `SmsManager` فعلي، PendingIntent مستقل لتقرير الإرسال وتقرير التسليم. «مُرسلة» لا تتحول إلى «مستلمة» إلا بتقرير التسليم.
- `emergency/EmergencyDispatchWorker.kt` + `HttpEmergencyTransport`: طابور WorkManager وHTTPS بموهلة 8 ثوانٍ، توقيع في الرأس، ولا يقبل ACK إلا إذا طابق id وnonce وHMAC.
- `emergency/EmergencyManager.kt`: إنشاء الحادث وحفظه في Room وتفعيل الموقع والطابور من زر واحد. الإلغاء يوقف المتابعة ولا يحذف الأدلة أو سجل الإرسال.
- `data/SyncRecord` + migration Room من 1 إلى 2: حقول النقل والتوقيع والمحاولات والموعد والخطأ، دون destructive migration.
- `ui/screen/FamilyScreen.kt`: إضافة وحذف جهة موثوقة في SQLCipher، وطلب `SEND_SMS` وقت الحاجة.
- `ui/screen/EmergencyScreen.kt`: زر استغاثة حقيقي وآخر موقع وهامش خطأ، ولا يختلق إحداثيات إذا لم توجد.

### 1.4 الأدلة ومنع التعطيل
- `evidence/EvidenceChain.kt`: AES-256-GCM، AAD يربط الحادث والوقت والرابط السابق، SHA-256 للنص والشيفرة، وسلسلة hash تكشف الحذف والترتيب والتعديل.
- `evidence/EvidenceVault.kt`: كتابة ملفات مشفرة داخل مساحة التطبيق و`fsync` قبل تحديث الفهرس. مفتاح البيانات داخل التفضيلات المشفرة، وليس ادعاء تصدير مفتاح hardware Keystore.
- `audio/AudioRecorderManager.kt`: مسار `stopRecordingEncrypted` يشفّر التسجيل ويربطه بالحادث، وشاشة الطوارئ تطلب الميكروفون بموافقة ظاهرة. لا يُحذف الأصل المؤقت إلا بعد نجاح إنشاء الدليل المشفر. لم يُختبر الميكروفون على جهاز.
- `admin/FamilyRescueDeviceAdminReceiver.kt` + XML بأقل سياسات (`watch-login`, `force-lock`) وManifest صحيح. وجوده **لا يجعل التطبيق Device Owner**.

---

## 2. ما نُفّذ في مركز العمليات `/rescue`

- قاعدة PostgreSQL بستة جداول تشغيلية: جهات موثوقة، حوادث، مواقع، رسائل، أدلة، تدقيق.
- خريطة Leaflet/OpenStreetMap تفاعلية: مسار المواقع، دائرة هامش الخطأ، نقر لتحديد نقطة، حساب المسافة والاتجاه.
- موقع الجهاز عبر Geolocation الحقيقي مع accuracy المقدم من المتصفح. النقر اليدوي موسوم `MANUAL` ولا يمكن اختيار UWB/RTT وهمياً.
- إنشاء استغاثة من زر واحد ورسالة مستقلة لكل جهة. بلا قناة تبقى `stored` لا `sent`.
- إرسال HTTPS فعلي بموهلة وتراجع، مع منع عناوين الشبكة الداخلية لتقليل SSRF.
- `/api/rescue/receive`: مستقبل يتحقق من الرسالة الأصلية والتوقيع ويُصدر ACK. `/api/rescue` لا يغيّر الحالة إلى `acknowledged` إلا بعد تحقق HMAC وid وnonce.
- تشفير ملفات حتى 2MB بـAES-256-GCM وسلسلة SHA-256، وفحص يفك السجلات في الذاكرة دون نشر نسخة عامة.
- مفاتيح 32 بايت تُقرأ من `RESCUE_SIGNING_KEY` و`RESCUE_EVIDENCE_KEY` إن وجدت، وإلا تُنشأ محلياً في `.data/` بصلاحية 0600 ولا تدخل Git.
- محلل مؤشرات مخاطر مطابق لمنطق Android، مع عرض النتيجة والثقة والأسباب والإجراء ومنع الإرسال التلقائي.
- سجل تدقيق لكل حادث وموقع وتقييم ودليل واستلام.

---

## 3. نتائج البناء والاختبارات الفعلية

| الاختبار | النتيجة | الدليل |
|---|---|---|
| `./gradlew :app:assembleDebug :app:testDebugUnitTest` | **BUILD SUCCESSFUL** | `/tmp/android-verified.log` |
| اختبارات Kotlin/JVM | **37 اختباراً، 0 فشل، 0 خطأ** | ملفات `app/build/test-results/testDebugUnitTest/*.xml` |
| APK الناتج | **موجود** | `android/app/build/outputs/apk/debug/app-debug.apk` |
| حجم APK | **38,297,831 بايت** | `stat` |
| SHA-256 لـAPK | `fef4fc95763ae2cb42d081c2a98925aac06413ec782e7282c86bb01e00663a04` | `sha256sum` |
| `node --test scripts/duress-core.test.mjs` | **11/11** | سجل node |
| `node --experimental-strip-types --test scripts/rescue-engine.test.mjs` | **8/8** | `/tmp/rescue-engine-tests.log` |
| تسجيل موقع في PostgreSQL | **نجح** | ظهر سجل GPS بدقة 12.5م |
| إنشاء حادث ونسخة محلية | **نجح** | `local/stored` دون ادعاء إرسال |
| مستقبل التوقيع المحلي | **HTTP 200 + ACK صالح** | تم إصدار id/nonce/signature المطابق |
| قبول ACK الصحيح | **نجح وتحولت الرسالة إلى acknowledged** | `/tmp/ack-result.json` |
| ACK مزيف | **مرفوض HTTP 403** | `/tmp/badack-result.json` |
| تشفير دليل وفكّه للتحقق | **نجح؛ valid=true لسجل واحد** | `/tmp/r4.json`, `/tmp/r5.json` |
| إرسال HTTPS عبر رابط المعاينة العام | **فشل HTTP 403** | بوابة المعاينة نفسها ترفض `/api/health` خارجياً بـ403؛ لم يُسجل كنجاح |
| `next typegen`, `tsc`, `next build` | **ناجحة** | سجلات التحقق النهائية |

### أخطاء حقيقية اكتشفتها الاختبارات وأُصلحت
1. أول فشل إرسال كان يعيد المحاولة فوراً؛ اختبار Outbox فشل ثم أصبح التأخير 15 ثانية.
2. `const val` مع `String.repeat` منع تجميع Kotlin؛ تحول إلى `val`.
3. قالب اختبار Kotlin فسّر `$BBBB` كمتغير؛ أُصلح الاختبار.
4. `BufferedOutputStream.fd` غير موجود؛ استخدم `FileOutputStream` مع `flush` و`sync`.
5. عملية Gradle الأصلية قُتلت بسبب حد الذاكرة؛ خُفض Xmx إلى 1024m وعامل واحد وKotlin in-process.

---

## 4. ما لم يُنفّذ أو لم يُختبر

- **لم يُشغّل APK على هاتف أو محاكي**؛ لا يوجد Emulator في البيئة. البناء والاختبارات JVM لا تثبت سلوك UI أو SMS أو GPS على العتاد.
- لم تُرسل SMS حقيقية ولم يُختبر تقرير تسليمها؛ الكود مبني وغير مختبر على شبكة اتصال.
- لم يُختبر Wi-Fi RTT أو UWB أو BLE positioning على عتاد؛ الموجود فحص قدرة وحسابات/مصادر صادقة فقط.
- لم يُفعّل Nearby Connections/Wi-Fi Direct. السبب: لا يجوز تفعيل نقل حساس قبل اقتران وتبادل مفاتيح وتأكيد رمز الطرفين.
- لم يُطبق LockSettingsService أو NetworkPolicyManager على AOSP، ولم تُبنَ صورة نظام، ولم يُختبر Device Owner أو Factory Reset أو SELinux.
- التطبيق APK عادي موقّع Debug، وليس priv-app ولا موقّعاً بمفتاح المنصة.
- الواجهة الظاهرية داخل تطبيق Android تعمل عند قفل التطبيق فقط؛ اعتراض قفل النظام يحتاج AOSP.
- لا يوجد نموذج تعلم عميق مدّرب. الموجود نموذج مؤشرات إحصائي قابل للتفسير وخط أساس متكيف، ولا يُسوّق على أنه شبكة عصبية.
- لا يوجد ضمان دقة 1–2م أو 10cm؛ هذه أرقام قدرة تقنيات في شروط خاصة وليست نتيجة قياس لهذا المشروع.

---

## 5. قرارات ومصادر جديدة

- Wi-Fi RTT: Android 9+، ثلاث نقاط وصول للـmultilateration، دقة نموذجية 1–2م في الشروط المواتية، ويعمل في الواجهة/خدمة أمامية، ويحتاج `NEARBY_WIFI_DEVICES` في Android 13+.  
  https://developer.android.com/develop/connectivity/wifi/wifi-rtt
- Nearby Connections: نقل P2P مشفر دون إنترنت عبر Bluetooth/BLE/Wi-Fi، لكن المصدر الرسمي يوصي بتأكيد authentication digits أو تشفير الرمز قبل المحتوى الحساس. لذلك لم يُفعّل بلا pairing.  
  https://developers.google.com/nearby/connections/overview  
  https://medium.com/androiddevelopers/two-way-communication-without-internet-nearby-connections-part-2-of-3-b118530cb84d
- بيئة AOSP على Windows تبقى كما في القرار السابق: المحاكي القابل للتعديل أولاً، لا بناء 400GB على بيئة 20GB/4GB.

---

## 6. الخطوة التالية ذات الأولوية

1. تشغيل APK على محاكي `google_apis` x86_64 وتنفيذ اختبارات UI للإعداد والقفل والاستغاثة.
2. اختبار SMS على جهاز بشريحة وشبكة حقيقية بعد موافقة المستخدم، مع تسجيل sent/delivered الفعليين.
3. بناء pairing للأجهزة الموثوقة بمفاتيح عامة وتأكيد رمز الطرفين، ثم Nearby Connections كقناة offline.
4. دمج RTT/UWB فقط في موقع اختبار له مراسٍ معروفة وخريطة، وقياس الخطأ الحقيقي.
5. بعد ذلك فقط priv-app وDevice Owner واختبار عزل UID على المحاكي، ثم مكونات AOSP المطلوبة.
