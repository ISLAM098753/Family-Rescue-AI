# تقرير الجلسة الهندسية — 2027-01-01

**المشروع:** FAMILY RESCUE AI
**المستودع المقروء:** https://github.com/ISLAM098753/Family-Rescue-AI (فرع `master`)
**طريقة القراءة:** استُنسخ المستودع كاملاً وقُرئت كل ملفاته: `README.md`، `PROJECT_STATE.md`، `ROADMAP.md`، `TECHNICAL_DECISIONS.md`، `CHANGELOG.md`، `TEST_RESULTS.md`، `docs/MASTER_PROJECT_SPECIFICATION_AR.md` (19 قسماً)، و`AndroidManifest.xml`، و14 ملف Kotlin، وملفات Gradle و wrapper.

> قاعدة هذه الجلسة نفسها كما في وثيقة المشروع: **لا يُقال إن شيئاً «يعمل» إلا إذا نُفِّذ واختُبر.**

---

## 1. ما أُنجز فعلاً في هذه الجلسة

### 1.1 بحث موثق (11 نتيجة بمصادر)
نُفِّذ بحث على الويب في خمسة محاور، وكل نتيجة في الدفتر تحمل مصدرها ودرجة ثقتها:

| # | المحور | أبرز نتيجة |
|---|---|---|
| 1 | عزل الشبكة | `NetworkPolicyManagerService.setUidPolicy` عبر `MANAGE_NETWORK_POLICY` هو الآلية الصحيحة؛ كود الخدمة نفسه يحمل تعليقاً بوجود قائمة استثناء لخدمات حرجة — وهي القناة الطوارئ المطلوبة |
| 2 | جدار حماية بلا جذر | كل حل بـ `VpnService` يعرض أيقونة مفتاح VPN وإشعاراً دائماً → **يكسر الواجهة الظاهرية** ويُرفض لوضع الاستغاثة |
| 3 | priv-app | ملف `privapp-permissions` على **نفس القسم**؛ غيابه على بناء enforced يمنع الإقلاع؛ المزايا `dangerous` تذهب لـ `default-permissions` لا هنا |
| 4 | سلّم الصلاحيات | خمس درجات تتحقق بـ `dumpsys` لا بادعاء؛ `REBOOT: granted` + السياق `platform_app` هما الدليلان |
| 5 | إعادة الضبط | `/data` يُمسح فقط؛ Device Owner مخزّن فيه فيزول؛ البقاء من قسم النظام وحده |
| 6 | Windows 10 + Cuttlefish | KVM داخل WSL2 **غير موثوق** على ويندوز 10 (إصلاح معلّق في WSL PR #41914) → Cuttlefish مؤجَّل، والمحاكي هو الطريق |
| 7 | تكلفة AOSP | 400 غيغا (250 + 150) و64 غيغا ذاكرة رسمياً؛ تجربة منشورة نجحت على 16 + swap في ~8 ساعات |
| 8 | سلّم النشر | `-writable-system` ← `root` ← `disable-verity` ← `remount` ← `push` ← `chmod 644` ← `reboot`، بثلاثة مصادر متطابقة |
| 9 | قواعد الاستغاثة | فحص خانة الاستغاثة **أولاً**، استجابة متطابقة وبنفس الزمن، لا أثر في الواجهة ولا في الملفات |
| 10 | إخفاء الإشعارات | من `NotificationManagerService` فقط — مستحيل من تطبيق عادي |
| 11 | التوقيع وحده لا يكفي | التوقيع + المجلد + قائمة السماح = ثلاثة شروط تتحقق معاً |

### 1.2 ملفات هندسية مكتوبة (9 ملفات)
موجودة في مكتبة الملفات الهندسية داخل الدفتر، وكلها **مسودّة تصميمية غير مطبَّقة**:

1. `privapp-permissions-com.familyrescue.xml` — الحد الأدنى من المزايا المميزة
2. `default-permissions/com.familyrescue.xml` — منح المزايا الخطيرة عند التجهيز
3. `Android.bp` — `certificate: "platform"` + `privileged: true` + `required`
4. `family_rescue.mk` — `PRODUCT_PACKAGES` + نسخ ملفات السماح + `PRODUCT_SEPOLICY_DIRS`
5. `sepolicy` — `file_contexts` + `familyrescue_service.te` مع `neverallow`
6. مسوّدة diff لـ `LockSettingsService.java` — اعتراض خانة الاستغاثة في قفل النظام
7. `scripts/deploy-priv-app.sh` — سلّم النشر الكامل مع أوامر التحقق
8. `EmergencyChannelGuard.kt` — عزل UID + شبكة طوارئ بقدرات مستثناة
9. `FamilyRescueDeviceAdminReceiver.kt` — `setUninstallBlocked` وقيود الجهاز

### 1.3 دفتر هندسي تفاعلي (هذا المشروع)
تطبيق Next.js + PostgreSQL يعرض كل ما سبق:

| المسار | المحتوى |
|---|---|
| `/` | قراءة المستودع بـ 12 وحدة مصنّفة، مصفوفة القدرات (9 وظائف × 4 طبقات)، 11 نتيجة بحث بمصادرها |
| `/duress` | آلة حالة القرار كرسم SVG، **محاكاة كلمتَي المرور التفاعلية**، جدول «ما يحتاجه كل أمر فعلاً»، القواعد الخمس |
| `/aosp` | سلّم الصلاحيات الخمسة بأوامر التحقق، عارض الملفات الهندسية التسعة، البقاء بعد إعادة الضبط، بقية المعمارية |
| `/lab` | خمسة خيارات بيئة البناء بجدول تكاليف، خطة التنفيذ الثمانية، سجل الاختبارات، خارطة الطريق الـ18 |
| `POST /api/simulate` | يسجّل أحداث المحاكاة في PostgreSQL ويعرضها في سجل الأحداث |

### 1.4 اختبار حقيقي نُفِّذ (وليس مُدَّعى)
`scripts/duress-core.test.mjs` — 11 اختباراً عبر `node --test`.

**النتيجة: 11/11 ناجح.**

الاختبار يعيد تنفيذ معاملة `PasswordHashing` الأصلية (PBKDF2-HMAC-SHA256، 100,000 تكرار، ملح 16 بايت، مقارنة ثابتة الزمن) بلغة قابلة للتشغيل هنا، لأن النسخة Kotlin تعتمد على `android.util.Base64` فلا تعمل خارج إطار Android. **الفرق مُوثَّق: هذا يتحقق من المعالجة ومن ترتيب القرار، لا من كود Kotlin نفسه.**

**عطل حقيقي عُثر عليه وأُصلح أثناء الاختبار:**
`verifyPassword` كانت تسقط بـ `TypeError` عند تلقّي سجل تالف (بدون فاصل `$`) بدل أن تُعيد `false`. هذا سيناريو مذكور صراحة في خارطة طريق المشروع (`اختبار قرار التحقق: … بيانات تالفة`). أُضيف حماية للصيغة والطول قبل التجزئة.

---

## 2. ما لم يُنفَّذ — بلا لفّ

| البند | السبب |
|---|---|
| أي تعديل على Android أو صورة نظام | لا شجرة AOSP ولا محاكي في بيئة العمل |
| نشر priv-app أو منح المزايا المميزة | لا Android SDK ولا محاكي |
| Device Owner واختبار إعادة الإقلاع | يسبقه ما سبق |
| عزل شبكة فعلي أو قناة طوارئ عاملة | يتطلب الدرجات 3–4 من السلّم |
| اعتراض كلمة مرور قفل النظام | مسوّدة diff فقط، لم تُطبَّق على أي فرع |
| سياسة SELinux فعلية | لم تُدخل في أي شجرة بناء |
| شاشة الإعداد الأولي وشاشة القفل | ما زالت أول مهمة عملية في التطبيق |
| إرسال استغاثة حقيقي (SMS/إنترنت) | المسار هيكل فارغ في المستودع |
| اقتران الأجهزة الموثوقة وتوقيع الرسائل | غير منفَّذ |
| مزامنة فعلية وتشفير ملفات الصوت | `SyncManager` هيكل فارغ |
| ذكاء اصطناعي | غير منفَّذ |
| **الدفع إلى مستودع GitHub** | لا توجد بيانات اعتماد GitHub في هذه البيئة. الملفات جاهزة في `docs/UPDATES_FOR_UPSTREAM_REPO.md` للدمج يدوياً |

---

## 3. نتائج الاختبارات الفعلية

| # | الأمر | النتيجة | ملاحظة |
|---|---|---|---|
| 1 | `node --test scripts/duress-core.test.mjs` | **11/11 ناجح** | نُفِّذ في هذه الجلسة، بعد إصلاح عطل السجل التالف |
| 2 | `npx next typegen` | **نجح** | أنواع المسارات وُلّدت |
| 3 | `npm exec tsc -- --noEmit` | **نجح** | صفر خطأ |
| 4 | `npm run build` | **نجح** | 7 مسارات، منها 5 ديناميكية تقرأ قاعدة البيانات |
| 5 | `npx drizzle-kit push` | **نجح** | 5 جداول: findings, artifacts, roadmap_items, test_results, sim_events |
| 6 | `./gradlew :app:assembleDebug` (المستودع الأصلي) | **نجح** — مُسجَّل من الجلسة السابقة | 3m24s، APK بحجم 38,151,998 بايت |
| 7 | نشر priv-app على محاكي | **لم يُنفَّذ** | لا محاكي |
| 8 | عزل الشبكة الفعلي | **لم يُنفَّذ** | يتطلب priv-app موقّعاً |
| 9 | اختبار إعادة ضبط المصنع | **لم يُنفَّذ** | يتطلب صورة نظام |

---

## 4. المصادر المعتمدة

**رسمية:**
- AOSP build requirements — https://source.android.com/docs/setup/start/requirements
- Privileged permission allowlist — https://source.android.com/docs/core/permissions/perms-allowlist
- Cuttlefish virtual devices / Get started — https://source.android.com/docs/devices/cuttlefish
- NetworkPolicyManagerService (كود المصدر) — https://android.googlesource.com/platform/frameworks/base/+/b5d4f97126d1b64630af659f90d40f6516a494f6/services/java/com/android/server/net/NetworkPolicyManagerService.java
- Android VPN / Connectivity docs — https://developer.android.com/develop/connectivity/vpn
- Device owner / dedicated devices — https://developer.android.com/work/dpc/dedicated-devices
- Foreground services (location) — https://developer.android.com/develop/background-work/services/fgs/service-types#location
- Permission protection levels — https://developer.android.com/guide/topics/manifest/permission-element#plevel

**أخرى:**
- LineageOS: per-app network isolation (`fw_isolation`) — https://github.com/LineageOS/android_frameworks_base/commit/02c8c82854348f52afe2199f310f44b5f578b5b8
- WSL PR #41914 (nested virtualization on Windows 10) — https://github.com/microsoft/WSL/pull/41914
- What actually makes an Android app a system app — https://ignit.group/blog/what-actually-makes-an-android-app-a-system-app
- تجربة بناء AOSP داخل Docker/Cuttlefish — https://ignit.group/blog/intro-to-aosp-development
- ika (LineageOS داخل WSL2) — https://github.com/DesktopECHO/ika
- مشاريع استغاثة مفتوحة المصدر: https://github.com/dsidxavekko/duress-vault — https://github.com/Sasuke-Uchhiha28/Krypton_Vault — https://github.com/Hacker5055/app-4
- حلول عزل بلا جذر (VPN): https://github.com/ronedata/NetLocker — https://github.com/M66B/NetGuard

---

## 5. المسار التالي

**الخطوة التي تُنفَّذ فوراً (لا تحتاج نظاماً معدَّلا):**
1. شاشة الإعداد الأولي + شاشة القفل وربطهما بـ `DuressPasswordManager`.
2. اختبارات JVM داخل Gradle لقرار التحقق (تحويل اختبار `scripts/duress-core.test.mjs` إلى `app/src/test`).
3. إرسال SMS استغاثة حقيقي مع سجل نتائج صادق.

**الخطوة التي تُثبت أن النظام ممكن (تحتاج محاكي ويندوز فقط):**
4. تنفيذ `scripts/deploy-priv-app.sh` خطوة بخطوة ونقل كل صف إلى سجل الاختبارات.
5. `dpm set-device-owner` + اختبار إعادة الإقلاع.

**الخطوة التي لا تبدأ إلا بعد 4–5:**
6. عزل الشبكة عبر `MANAGE_NETWORK_POLICY` مع قناة طوارئ مستثناة، والتحقق بقياس باقة حقيقية.
7. عند ثبوت أن تعديل `LockSettingsService` أو `NotificationManagerService` لا مفرّ منه: شجرة AOSP على وحدة معالجة مستقلة أو CI — لا على ويندوز 10.
