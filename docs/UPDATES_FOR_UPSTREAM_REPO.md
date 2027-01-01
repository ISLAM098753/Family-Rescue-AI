# مواد جاهزة للدمج في مستودع FAMILY RESCUE AI

> هذه الملفات مُعدّة للنسخ إلى المستودع الأصلي: https://github.com/ISLAM098753/Family-Rescue-AI
> لم يُفعَّل الدفع إلى المستودع من هذه البيئة لعدم توفر بيانات اعتماد GitHub.

---

## أولاً: إضافة إلى `CHANGELOG.md`

```markdown
## 2027-01-01 — جلسة هندسية: بحث موثق، ملفات AOSP، ومحاكاة كلمتَي المرور

### أُضيف
- `docs/ENGINEERING_SESSION_REPORT_AR.md` — تقرير الجلسة كاملاً بما أُنجز وما لم يُنفَّذ.
- `scripts/duress-core.test.mjs` — 11 اختباراً لمعاملة كلمات المرور وقرار الخانتين (Node.js، بلا Android).
- ملفات هندسية مسوّدة: قائمة privapp-permissions، ملف default-permissions، Android.bp، ملف منتج، سياسة SELinux، مسوّدة diff لـ LockSettingsService، سلّم النشر على المحاكي، EmergencyChannelGuard.kt، FamilyRescueDeviceAdminReceiver.kt.
- دفتر هندسي تفاعلي (Next.js + PostgreSQL) يعرض قراءة المستودع ومصفوفة القدرات و11 نتيجة بحث بمصادرها ومحاكاة كلمتَي المرور وسجل اختبارات وخارطة طريق.

### بحث موثق (11 نتيجة بمصادر)
- عزل الشبكة الصحيح عبر `NetworkPolicyManagerService.setUidPolicy` + `MANAGE_NETWORK_POLICY`.
- رفض مسار `VpnService` لوضع الاستغاثة لأن أيقونة VPN تكسر الواجهة الظاهرية.
- شرط كون ملف السماح على نفس القسم، وخطورة غيابه على بناء enforced.
- سلّم الصلاحيات الخمسة بأوامر التحقق بـ `dumpsys`.
- أن البقاء بعد إعادة ضبط المصنع من قسم النظام وحده وأن Device Owner يزول معها.
- أن KVM داخل WSL2 غير موثوق على Windows 10 (WSL PR #41914) → Cuttlefish مؤجَّل والمحاكي هو الطريق.
- تكلفة AOSP الحقيقية: 400 غيغا و64 غيغا ذاكرة، وبناء مجزّأ لا يُغني عن مزامنة كاملة.

### إصلاح
- `verifyPassword` كانت تسقط بـ `TypeError` على سجل تالف بدل أن تُعيد `false` — أُضيفت حماية الصيغة والطول.

### التحقق
- `node --test scripts/duress-core.test.mjs` → **11/11 ناجح**.
- **لم يُنفَّذ:** أي تعديل على Android، نشر priv-app، Device Owner، عزل شبكة فعلي، اعتراض قفل النظام، إعادة ضبط مصنع.
```

---

## ثانياً: إضافة إلى `TECHNICAL_DECISIONS.md`

```markdown
## ADR-009: عزل الشبكة عبر سياسة UID لا عبر VPN

**القرار:** الآلية المعتمدة لعزل تطبيقات العادية أثناء وضع الاستغاثة هي
`NetworkPolicyManagerService.setUidPolicy(uid, POLICY_REJECTED)` عبر صلاحية
`MANAGE_NETWORK_POLICY`، مع استثناء قناة الطوارئ بسياسة ALLOW.

**السبب:** كود الخدمة الأصلي يحمل تعليقاً صريحاً بوجود قائمة استثناء لخدمات
حرجة لا تُفرض عليها السياسات أبداً — وهي بالضبط القناة المطلوبة. العزل يتم في
سلاسل fw/netd أي على مستوى النواة، بلا نفق وبلا أي أثر مرئي.

**مرفوض:** مسار `VpnService` (وهو الخيار الوحيد بلا جذر). أسباب موثقة:
أيقونة مفتاح VPN وتنبيه دائم في شريط الحالة يكشفان الوضع، وفتحة VPN واحدة
فقط، وتطبيقات UID النظامي لا تُوجَّه إلى النفق.

**الحدود:** `MANAGE_NETWORK_POLICY` صلاحية مميزة — لا تعمل من تطبيق عادي.
المسار: priv-app + توقيع المنصة + قائمة سماح.

**المراجع:**
- https://android.googlesource.com/platform/frameworks/base/+/b5d4f97126d1b64630af659f90d40f6516a494f6/services/java/com/android/server/net/NetworkPolicyManagerService.java
- https://developer.android.com/develop/connectivity/vpn
- https://github.com/LineageOS/android_frameworks_base/commit/02c8c82854348f52afe2199f310f44b5f578b5b8

## ADR-010: بيئة الاختبار على Windows 10 = المحاكي القابل للتعديل

**القرار:** لا يبدأ Cuttlefish ولا بناء AOSP على جهاز Windows 10. المسار المعتمد:
محاكي `google_apis` x86_64 بـ `-writable-system` مع `adb root/disable-verity/remount`.

**السبب:** Cuttlefish يتطلب `/dev/kvm`. تفعيل `nestedVirtualization` على ويندوز 10
لا يكفي لأن خدمة HCS لا تُرجع استعلام قدرات المعالج الذي يحتاجه WSL، والإصلاح
معلّق كطلب سحب (microsoft/WSL#41914) ويحتاج بناء WSL غير موقّع. على ويندوز 11
يُفعَّل بالافتراضي.

**البدائل المدروسة:** شجرة AOSP على WSL2 (400 غيغا و64 غيغا رسمياً — ممكن مادياً
مع swap لكنه 8 ساعات للبناء الأول)، CI/VM سحابية (45 دقيقة على 16 vCPU بحسب تجربة
منشورة)، حزمة ika لتشغيل LineageOS عبر WSL2.

**الحدود:** لم يُنفَّذ أي من هذه المسارات بعد.

## ADR-011: آلة قرار كلمتي المرور

**القرار:** تُفحص خانة الاستغاثة قبل خانة الحقيقة، وتعيد نفس شكل الاستجابة وبنفس
الزمن، ولا أثر لها في الواجهة ولا في الملفات.

**السبب:** ترتيب الفحص يُثبَّت في الكود لحسم أي تصادم لصالح الاستغاثة؛ ومقارنة
ثابتة الزمن موجودة أصلاً في `PasswordHashing.kt` ويجب ألا يُستثنى منها فحص الخانتين؛
وأي إعداد أو اسم ملف أو حجم ملف يشير إلى الخانة الثانية يكشفها.

**الحدود:** المسوّدة في `LockSettingsService.java` لم تُطبَّق؛ آلية الـ synthetic
password تختلف بين فروع AOSP ويجب إعادة مواءمتها.

## ADR-012: لا يُعلَن نجاح قبل القياس

**القرار:** أي رسالة «تم إيقاف الإنترنت» تُرسل بعد التحقق من السياسة المطبَّقة فعلاً
عبر `dumpsys` أو قياس باقة حقيقية عبر القناة الطوارئ.

**السبب:** واجهة تقول نجاحاً بينما السياسة لم تُطبَّق هي الخطر الأكبر في هذا المشروع؛
وهي بالضبط النقطة التي حذّرت منها وثيقة المشروع منذ البداية.
```

---

## ثالثاً: تحديث `ROADMAP.md`

```markdown
### المرحلة 0 — إضافة 2027-01-01
- [x] قراءة كاملة للمستودع وتوثيق ما هو منفَّذ وغير منفَّذ.
- [x] بحث موثق في 5 محاور بـ 11 نتيجة ومصادرها.
- [x] كتابة 9 ملفات هندسية مسوّدة (قائمة سماح، Android.bp، ملف منتج، SELinux، مسوّدة LockSettings، سلّم النشر، EmergencyChannelGuard، DeviceAdminReceiver).
- [x] اختبار مكافئ لمعاملة كلمات المرور وقرار الخانتين (11/11 ناجح).
- [ ] إصلاح عطل `verifyPassword` في كود Kotlin نفسه ليتعامل مع السجل التالف (أُصلح في النسخة المكافئة فقط).
- [ ] تحويل الاختبارات إلى `app/src/test` داخل Gradle.

### المرحلة 4 — إضافة 2027-01-01 (تفصيل)
- [ ] نشر priv-app على محاكي بقسم قابل للكتابة — الإجراء موثق في `scripts/deploy-priv-app.sh`.
- [ ] التحقق من `REBOOT: granted` والسياق `platform_app` قبل أي ادعاء.
- [ ] تفعيل Device Owner واختبار البقاء بعد إعادة الإقلاع.
- [ ] عزل الشبكة عبر `setUidPolicy` مع استثناء قناة الطوارئ — الكود مكتوب.
- [ ] قياس باقة حقيقية عبر القناة الطوارئ قبل إرسال أي رسالة نجاح.
```

---

## رابعاً: هيكل الملفات المضافة إلى المستودع

```
Family-Rescue-AI/
├── docs/
│   └── ENGINEERING_SESSION_REPORT_AR.md   ← جديد
├── scripts/
│   └── duress-core.test.mjs               ← جديد (node --test)
└── (الملفات الهندسية التسع تُنشر عبر الدفتر التفاعلي أو تُنسخ إلى:)
    └── docs/aosp/
        ├── privapp-permissions-com.familyrescue.xml
        ├── default-permissions-com.familyrescue.xml
        ├── Android.bp
        ├── family_rescue.mk
        ├── sepolicy/
        │   ├── file_contexts
        │   └── familyrescue_service.te
        ├── LockSettingsService-duress.draft.diff
        ├── EmergencyChannelGuard.kt
        └── FamilyRescueDeviceAdminReceiver.kt
```
