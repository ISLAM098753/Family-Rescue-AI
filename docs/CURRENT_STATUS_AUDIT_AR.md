# تدقيق الحالة الحالية — ملفات، تنفيذ، واختبارات

**وقت التدقيق:** 2027-01-01  
**مرجع المستودع الأصلي:** commit `9bac1dcf656085e6615be5a46a429d70ccb0a7cc`  
**نقاط العمل المحلية:** `3d1a16c` ثم `cc596e5` ثم `6f6e26d`.

> أُنتجت قائمة التعديلات والإنشاء بمقارنة SHA-256 لكل ملف مع clone جديد من المستودع، لا بالذاكرة. لا يوجد أي ملف محذوف من المستودع الأصلي.

## 1. الملفات التي قُرئت وفُحصت

### الوثائق الأصلية
`README.md`, `PROJECT_STATE.md`, `ROADMAP.md`, `TECHNICAL_DECISIONS.md`, `CHANGELOG.md`, `TEST_RESULTS.md`, `docs/MASTER_PROJECT_SPECIFICATION_AR.md`.

### Gradle وManifest والموارد
`build.gradle.kts`, `settings.gradle.kts`, `app/build.gradle.kts`, `gradle.properties`, `gradle/wrapper/*`, `app/src/main/AndroidManifest.xml`, وملفات `res` المستخدمة.

### كود Kotlin الأصلي
- `FamilyRescueApplication.kt`
- `audio/AudioRecorderManager.kt`
- `bluetooth/BluetoothManager.kt`
- `data/dao/{AppDatabase,EmergencyEventDao,FamilyMemberDao,SyncRecordDao}.kt`
- `data/entity/{EmergencyEvent,FamilyMember,SyncRecord}.kt`
- `emergency/EmergencyManager.kt`
- `location/{CompassManager,EmergencyLocationService,LocationManager}.kt`
- `security/{AuditLog,DuressPasswordManager,PasswordHashing,SecurityManager}.kt`
- `sync/SyncManager.kt`
- `ui/{MainActivity,NavigationController}.kt`
- `ui/screen/{EmergencyScreen,FamilyScreen,HomeScreen,SettingsScreen}.kt`
- `app/src/test/.../PasswordHashingTest.kt` و`app/src/androidTest/.../PasswordHashingInstrumentedTest.kt`

## 2. الملفات الأصلية التي عُدّلت داخل Android

القائمة التالية ناتجة عن المقارنة الفعلية مع upstream:

1. `CHANGELOG.md`
2. `PROJECT_STATE.md`
3. `ROADMAP.md`
4. `TEST_RESULTS.md`
5. `app/build.gradle.kts`
6. `app/src/main/AndroidManifest.xml`
7. `app/src/main/java/com/familyrescue/audio/AudioRecorderManager.kt`
8. `app/src/main/java/com/familyrescue/data/dao/AppDatabase.kt`
9. `app/src/main/java/com/familyrescue/data/dao/SyncRecordDao.kt`
10. `app/src/main/java/com/familyrescue/data/entity/SyncRecord.kt`
11. `app/src/main/java/com/familyrescue/emergency/EmergencyManager.kt`
12. `app/src/main/java/com/familyrescue/location/EmergencyLocationService.kt`
13. `app/src/main/java/com/familyrescue/security/PasswordHashing.kt`
14. `app/src/main/java/com/familyrescue/security/SecurityManager.kt`
15. `app/src/main/java/com/familyrescue/ui/MainActivity.kt`
16. `app/src/main/java/com/familyrescue/ui/screen/EmergencyScreen.kt`
17. `app/src/main/java/com/familyrescue/ui/screen/FamilyScreen.kt`
18. `app/src/main/java/com/familyrescue/ui/screen/HomeScreen.kt`
19. `app/src/main/java/com/familyrescue/ui/screen/SettingsScreen.kt`
20. `gradle.properties`
21. `app/src/main/java/com/familyrescue/sync/SyncManager.kt` — أزيلت المحاكاة الفارغة أثناء هذا التدقيق.

## 3. الملفات الجديدة داخل Android

1. `IMPLEMENTATION_LOG_AR.md`
2. `app/schemas/com.familyrescue.data.dao.AppDatabase/2.json`
3. `admin/FamilyRescueDeviceAdminReceiver.kt`
4. `ai/RiskAssessmentEngine.kt`
5. `ai/RiskMonitor.kt`
6. `emergency/EmergencyDispatchWorker.kt`
7. `emergency/EmergencyOutbox.kt`
8. `emergency/SmsEmergencyTransport.kt`
9. `emergency/SosProtocol.kt`
10. `evidence/EvidenceChain.kt`
11. `evidence/EvidenceVault.kt`
12. `location/GeoEngine.kt`
13. `location/IndoorPositioningCapabilities.kt`
14. `location/LastLocationStore.kt`
15. `security/Base64Codec.kt`
16. `security/UnlockPolicy.kt`
17. `ui/AccessGate.kt`
18. `res/xml/device_admin_receiver.xml`
19. `app/src/test/.../ai/RiskAssessmentEngineTest.kt`
20. `app/src/test/.../emergency/SosProtocolTest.kt`
21. `app/src/test/.../evidence/EvidenceChainTest.kt`
22. `app/src/test/.../location/GeoEngineTest.kt`
23. `app/src/test/.../security/UnlockPolicyTest.kt`
24. `app/src/androidTest/java/com/familyrescue/RescueRuntimeInstrumentedTest.kt` — أضيف للتشغيل على Android Runtime.

## 4. ملفات Fullstack الجديدة أو المعدلة

### جديدة
- `src/app/rescue/page.tsx`
- `src/components/rescue-dashboard.tsx`
- `src/components/rescue-map.tsx`
- `src/lib/rescue.ts`
- `src/lib/rescue-server.ts`
- `src/app/api/rescue/route.ts`
- `src/app/api/rescue/receive/route.ts`
- `scripts/rescue-engine.test.mjs`
- `docs/IMPLEMENTATION_REPORT_AR.md`
- `docs/CURRENT_STATUS_AUDIT_AR.md`

### معدلة
`src/db/schema.ts`, `src/lib/seed.ts`, `src/components/nav.tsx`, `package.json`, `package-lock.json`, `.gitignore`.

## 5. الوظائف المنفذة في الكود فعلياً

- إعداد كلمتين، قفل التطبيق، قرار الاستغاثة، رفض السجل التالف، وقفل المحاولات.
- Fused Location وحفظ آخر موقع ودقته ومصدره ووقته.
- حساب المسافة والاتجاه ودمج الموقع مع هامش خطأ وثقة.
- خط أساس متكيف ومؤشرات مخاطر قابلة للتفسير بلا إرسال تلقائي.
- رسائل SOS موقعة وOutbox وSMS callbacks وHTTPS ACK.
- جهات اتصال في SQLCipher وطلب الصلاحيات وقت الاستخدام.
- AES-GCM وسلسلة أدلة، وتشفير التسجيل الصوتي الاختياري.
- DeviceAdminReceiver وRoom v2 migration.
- فحص RTT/UWB/BLE دون توليد بيانات.
- مركز عمليات بخريطة ومواقع وحوادث ورسائل وأدلة وتدقيق.
- `SyncManager` لم يعد فارغاً: يخزن ويجدول، و`isOnline` يشترط `NET_CAPABILITY_VALIDATED`.

## 6. الأدلة الحالية

- `assembleDebug`: BUILD SUCCESSFUL.
- JUnit XML: 37 اختباراً، 0 failures، 0 errors.
- Node: 11 + 8 اختبارات ناجحة.
- APK: `android/app/build/outputs/apk/debug/app-debug.apk`.
- آخر SHA-256: `07633c9a07e4ebe51d5b28d1f6b0e8666a76f4a8238f3c6a383974893605f0e2`، والحجم 38,263,185 بايت بعد إضافة اختبار MANAGE_NETWORK_POLICY.
- AOSP ATD أقلع فعلاً: `sys.boot_completed=1`، `userdebug/test-keys`، Android 11 x86.
- `am instrument`: **OK (6 tests)** في 240.085 ثانية؛ الدليل `docs/evidence/am-instrument-results.txt`.
- `apksigner verify --print-certs`: الشهادة `C=US, O=Android, CN=Android Debug`؛ إثبات أنه Debug وليس Platform-signed.
- `aapt`: minSdk 24، targetSdk 34.
- اختبار Fullstack: ACK صحيح قُبل، ACK مزيف رُفض 403، وسلسلة الأدلة `valid=true`.

## 7. AOSP والنظام — الجواب الدقيق

- لم تُبنَ شجرة AOSP ولم يُعدّل `frameworks/base` أو خدمة نظام.
- لم تُنتج ROM ولم يُطبق `LockSettingsService` أو SELinux على صورة.
- الملفات في `docs/aosp/` مسودات دمج، وليست دليلاً على تعديل نظام.
- المنجز فعلياً هو تطبيق Android + نواة اختبار + ملفات تكامل مستقبلية.
- أُنشئ AOSP ATD AVD وأقلع فعلاً وشُغّل عليه التطبيق والاختبارات. هذا استخدام لصورة AOSP جاهزة، وليس بناء أو تعديل مصدر Android.
- `adb disable-verity` نجح، لكن الجهاز بقي offline بعد reboot وcold restart؛ لم يكتمل `adb remount` ولا push إلى priv-app ولا إثبات منح MANAGE_NETWORK_POLICY.

## 8. العقبات الفعلية أثناء إنشاء بيئة الاختبار

1. لا Java/SDK في البداية → ثُبت JDK 17 وSDK 34 محلياً.
2. Gradle قُتل بسبب الذاكرة → Xmx1024m وعامل واحد.
3. لا `/dev/kvm` وEmulator يرفض `-accel off` → `ANDROID_I_WANT_MY_TCG=yes`.
4. `libX11-xcb.so.1` مفقودة → أضيفت محلياً من حزمة Debian دون تعديل النظام العام.
5. تعطل QEMU hanging thread → وجد مرجع مفتوح المصدر أن RLIMIT_NOFILE قد يسببه؛ ضُبط `ulimit -Sn 4096`.
6. x86_64 وGoogle APIs x86 استهلكا حتى 3.2GB ولم يكتمل الإقلاع.
7. صورة ATD الأولى فشلت للمساحة: 5.78GB متاحة مقابل 7.37GB لازمة → حُذفت الصور التجريبية الزائدة فقط وتوفر 15GB.
8. بوابة المعاينة العامة ترفض HTTPS بـ403؛ مسار المستقبل المحلي والتوقيع اختُبرا بدلاً من ادعاء تسليم خارجي.

## 9. ما لم يُختبر بعد

- مهمة Gradle `connectedDebugAndroidTest` لم تنجح بسبب ddmlib/Unknown API Level، لكن تشغيل `am instrument` المباشر نجح: 6/6.
- GPS وSMS والميكروفون على عتاد.
- privileged install و`privapp-permissions` و`dumpsys`.
- Device Owner وFactory Reset.
- Nearby وRTT/UWB الحقيقيان.
- بناء AOSP وصورة النظام.

## 10. المطلوب للوصول إلى البناء والاختبار الكاملين

البناء موجود بالفعل. المتبقي ليس «جعل APK يُبنى» بل:
1. ~~إقلاع AVD خفيف~~ — تم على AOSP ATD x86.
2. ~~تثبيت APK وتشغيل instrumentation~~ — تم يدوياً عبر ADB و`am instrument`: 6/6.
3. حل offline بعد `disable-verity` ثم إكمال `remount` وpriv-app وallowlist والتحقق بـ`dumpsys`.
4. توقيع Platform test key على صورة متوافقة ثم إعادة اختبار الصلاحيات.
5. Device Owner واختبار reboot، ثم تعديلات AOSP المحددة عند ثبوت الحاجة.

## مصدر عائق Emulator hanging thread

مشروع مفتوح المصدر وثّق الحالة نفسها وربطها بعدد file descriptors و`ulimit -Sn 4096`:
https://github.com/avillagran/ot3-android/pull/15

مرجع remount الرسمي:
https://android.googlesource.com/platform/system/core/+/master/fs_mgr/README.overlayfs.md
