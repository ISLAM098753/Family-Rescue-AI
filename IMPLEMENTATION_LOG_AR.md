# سجل التنفيذ والتحقق — 2027-01-01

## أوامر البناء المنفذة

```bash
export JAVA_HOME=/app/.tools/jdk
export ANDROID_HOME=/app/.tools/android-sdk
./gradlew :app:assembleDebug :app:testDebugUnitTest --no-daemon --max-workers=1
```

النتيجة الأخيرة: **BUILD SUCCESSFUL**. الاختبارات: **37 tests / 0 failures / 0 errors**.
APK: `app/build/outputs/apk/debug/app-debug.apk`، 38,297,831 بايت.
SHA-256: `fef4fc95763ae2cb42d081c2a98925aac06413ec782e7282c86bb01e00663a04`.

## الوحدات التي أصبحت منفذة في الكود

- إعداد كلمتين وقفل التطبيق وقرار الاستغاثة دون رسالة كاشفة.
- حفظ آخر موقع ومصدره ودقته وتحديثات Fused.
- حساب المسافة والاتجاه ودمج مصادر الموقع بثقة وهامش خطأ.
- خط أساس سرعة متكيف ومؤشرات مخاطر محلية بلا إرسال تلقائي.
- رسائل موقعة وOutbox وSMS sent/delivered callbacks وHTTPS ACK.
- جهات اتصال في SQLCipher وطلب SEND_SMS وقت الاستخدام.
- AES-GCM وسلسلة أدلة ومقاومة العبث على مستوى التحقق.
- Device Admin receiver وRoom migration وفحص RTT/UWB/BLE.

## المشكلات الفعلية والحلول

| المشكلة | الحل |
|---|---|
| قتل Gradle daemon في بيئة 4GB | Xmx1024m، عامل واحد، Kotlin in-process |
| سجل كلمة مرور تالف قد يوقف القرار | التحقق من الصيغة والطول وإرجاع false |
| اختبار Outbox: أول retry فوري | delays[attempts] وأول تأخير 15 ثانية |
| `BufferedOutputStream.fd` | FileOutputStream + flush + fd.sync |
| AndroidKeyStore لا يسمح بتصدير `.encoded` غالباً | مفتاح بيانات مستقل داخل EncryptedSharedPreferences، بلا ادعاء تصدير hardware key |

## لم يُنفذ

لا جهاز/محاكي، لا SMS حقيقي، لا GPS حقيقي، لا Nearby، لا قياس RTT/UWB، لا privileged install، لا Device Owner، لا AOSP، لا Factory Reset. لا يوجد ادعاء بأي نتيجة لهذه البنود.

## المصادر

- Wi-Fi RTT: https://developer.android.com/develop/connectivity/wifi/wifi-rtt
- Nearby Connections: https://developers.google.com/nearby/connections/overview
- تأكيد Nearby authentication digits: https://medium.com/androiddevelopers/two-way-communication-without-internet-nearby-connections-part-2-of-3-b118530cb84d
