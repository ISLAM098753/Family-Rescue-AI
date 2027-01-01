/* eslint-disable @next/next/no-img-element */
import { db } from "@/db";
import { artifacts } from "@/db/schema";
import { asc } from "drizzle-orm";
import { ensureSeeded } from "@/lib/seed";
import { Reveal } from "@/components/reveal";
import { Chip, SectionHead, Callout } from "@/components/bits";
import { CodeArtifacts } from "@/components/code-artifact";

export const dynamic = "force-dynamic";

const RUNGS = [
  {
    n: "1",
    ar: "تطبيق عادي",
    path: "/data/app",
    dom: "untrusted_app",
    gain: "لا مزايا مميزة. يُحذف مع إعادة ضبط المصنع.",
    verify: "dumpsys package → flags= بدون SYSTEM",
    tone: "missing" as const,
  },
  {
    n: "2",
    ar: "تطبيق نظام",
    path: "/system/app أو /product/app",
    dom: "platform_app مع التوقيع",
    gain: "FLAG_SYSTEM ويبقى بعد إعادة الضبط، لكنه لا يحصل على المزايا المميزة وحده.",
    verify: "dumpsys package → FLAG_SYSTEM: true",
    tone: "partial" as const,
  },
  {
    n: "3",
    ar: "تطبيق مميز",
    path: "/system/priv-app أو /system_ext/priv-app",
    dom: "priv_app",
    gain: "أهلية المزايا ذات protectionLevel signature|privileged — تُصدر فعلياً فقط بوجود قائمة السماح على نفس القسم.",
    verify: "privateFlags= PRIVILEGED + سطر REBOOT: granted",
    tone: "partial" as const,
  },
  {
    n: "4",
    ar: "موقّع بمفتاح المنصة",
    path: "apksigner + platform.pk8",
    dom: "platform_app",
    gain: "مزايا signature كاملة: MANAGE_NETWORK_POLICY وغيرها.",
    verify: "dumpsys → REBOOT: granted والسياق u:r:platform_app:s0",
    tone: "done" as const,
  },
  {
    n: "5",
    ar: "مدمج في الصورة",
    path: "Android.bp + PRODUCT_PACKAGES",
    dom: "محدَّد عبر seapp_contexts",
    gain: "يبقى بعد إعادة ضبط المصنع ما دام قسم النظام لم يُستبدل. هذا هو شرط النسخة المخصصة.",
    verify: "صورة مبنية → إقلاع → إعادة ضبط → التطبيق موجود",
    tone: "done" as const,
  },
];

const SUBSYSTEMS = [
  {
    ar: "تحديد الموقع",
    icon: "GPS",
    status: "partial" as const,
    today: "آخر موقع معروف عبر FusedLocationProvider، وخدمة أمامية بإشعار بلا تحديثات موقع بعد.",
    need: "تشغيل الخدمة عند توفر شروط foreground service فقط، وحفظ آخر موقع قبل انقطاع الاتصال بدقة ووقت ومصدر، وربطه بسجل الطوارئ.",
  },
  {
    ar: "البوصلة",
    icon: "COMPASS",
    status: "done" as const,
    today: "Rotation Vector مع احترام غياب الصلاحية أو الحساس.",
    need: "دمج الاتجاه مع مسار الطوارئ لتحسين تقدير الحركة عند فقدان GPS.",
  },
  {
    ar: "البلوتوث",
    icon: "BT",
    status: "partial" as const,
    today: "حالة واسم وعنوان مع فحص الصلاحية — كقراءة فقط.",
    need: "هوية جهاز بمفتاح عام لا بعنوان MAC (العنوان قد يكون محجوباً أو متغيراً)، ومسح مستمر للأجهزة الموثوقة أثناء وضع الاستغاثة.",
  },
  {
    ar: "السجل الأمني المشفَّر",
    icon: "LOG",
    status: "partial" as const,
    today: "سجل تدقيق داخل تفضيلات مشفرة AES256-GCM.",
    need: "سجل تappend-only بسلسلة تجزئة hash chain يُخزَّن في SQLCipher، ومرآته خارج الجهاز — وإلا يزول مع إعادة الضبط. كل حدث يحمل: النوع، الوقت، الطبقة المنفِّذة، ونتيجة التحقق.",
  },
  {
    ar: "المزامنة الآمنة",
    icon: "SYNC",
    status: "none" as const,
    today: "طابور فارغ داخل التطبيق — لا إرسال فعلي.",
    need: "بلا خادم مركزي: نقل مباشر عبر Wi-Fi Direct أو Bluetooth، مفاتيح عامة لكل جهاز، توقيع كل رسالة يمنع إعادة الإرسال، وتدوير المفاتيح، ودرجات صلاحية (مشاهدة / رنين / طوارئ / إدارة).",
  },
  {
    ar: "الذكاء الاصطناعي",
    icon: "AI",
    status: "none" as const,
    today: "غير موجود.",
    need: "طبقة تحليل قابلة للتبديل خلف واجهة واحدة تستقبل سلسلة أحداث مُرمَّزة، وتُخرج احتمالات لا اتهامات: نمط حركة غير معتاد، انقطاع اتصال مفاجئ، استخدام غير معتدل. تُبنى فوق السجل المشفَّر لا فوق بيانات خام.",
  },
];

export default async function AospPage() {
  await ensureSeeded();

  const artifactRows = await db.select().from(artifacts).orderBy(asc(artifacts.sortOrder));

  const views = artifactRows.map((a) => ({
    slug: a.slug,
    title: a.title,
    kind: a.kind,
    path: a.path,
    language: a.language,
    code: a.code,
    notes: a.notes,
  }));

  return (
    <div className="mx-auto max-w-6xl space-y-24 px-6 py-14 md:px-10 md:py-20">
      <section>
        <SectionHead
          n="03"
          en="AOSP INTEGRATION"
          ar="تعديلات النظام والدمج في الصورة"
          lead={
            <>
              التطبيق لا يصبح نظاماً بمجرد الصلاحيات في الملف الواحد. الطريق سلّم من خمس درجات، وكل
              درجة تُتحقق بأمر فحص لا بادعاء. الملفات في هذا القسم مُعدّة للتطبيق على فرع AOSP
              مستهدف، ولم تُطبَّق على أي شجرة مصدر بعد.
            </>
          }
        />

        <div className="mt-8 space-y-3">
          {RUNGS.map((r, i) => (
            <Reveal key={r.n} delay={i * 70}>
              <div
                className={`sheet grid gap-4 p-5 md:grid-cols-[auto_minmax(0,1.1fr)_minmax(0,1.4fr)_minmax(0,1fr)] md:items-start ${
                  ["md:ms-0", "md:ms-4", "md:ms-8", "md:ms-12", "md:ms-16"][i] ?? "md:ms-0"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-9 w-9 items-center justify-center border font-mono text-sm ${
                      r.tone === "done"
                        ? "border-navy text-navy"
                        : r.tone === "partial"
                          ? "border-warm text-ink-2"
                          : "border-signal text-signal"
                    }`}
                  >
                    {r.n}
                  </span>
                  <span className="marker">{r.dom}</span>
                </div>

                <div>
                  <h3 className="text-[1.1rem]">{r.ar}</h3>
                  <code className="mt-1 block break-all font-mono text-[0.72rem] text-navy" dir="ltr">
                    {r.path}
                  </code>
                </div>

                <p className="text-[0.9rem] leading-7 text-ink-2">{r.gain}</p>

                <div>
                  <p className="marker">VERIFY</p>
                  <p className="mt-1 font-mono text-[0.72rem] leading-6 text-ink" dir="ltr">
                    {r.verify}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal>
          <div className="mt-6">
            <Callout tone="signal" title="القاعدة التي تمنع الادعاء الكاذب">
              أي اختبار يُعلِن نجاحاً قبل ظهور السطر الثالث من الدرجة الرابعة —{" "}
              <code className="font-mono text-[0.8em]" dir="ltr">REBOOT: granted</code> — كاذب. المزايا
              المميزة لا تُمنح بالتوقيع وحده، ولا بالمجلد وحده، بل بالشرطين معاً مع قائمة السماح على
              نفس القسم.
            </Callout>
          </div>
        </Reveal>
      </section>

      <section>
        <SectionHead
          n="03.1"
          en="ENGINEERING ARTIFACTS"
          ar="الملفات الهندسية الجاهزة"
          lead={
            <>
              تسعة ملفات كُتبت لهذه الجلسة: قائمتا السماح، تعريف الوحدة، ملف المنتج، سياسة SELinux،
              مسوّدة اعتراض قفل النظام، سلّم النشر، عزل الشبكة مع قناة الطوارئ، وحارس الجهاز.
            </>
          }
        />
        <div className="mt-8">
          <CodeArtifacts items={views} />
        </div>
      </section>

      <section>
        <SectionHead
          n="03.2"
          en="SURVIVAL & ANTI-TAMPER"
          ar="البقاء بعد إعادة الضبط والحماية من التعطيل"
          lead={
            <>
              إعادة ضبط المصنع تمسح <code className="text-navy" dir="ltr">/data</code> فقط. كل ما في{" "}
              <code className="text-navy" dir="ltr">/system</code> و{" "}
              <code className="text-navy" dir="ltr">/system_ext</code> و{" "}
              <code className="text-navy" dir="ltr">/product</code> يبقى. من هنا تُشتق النسختان.
            </>
          }
        />

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <Reveal>
            <div className="sheet h-full border-navy/30 p-5">
              <span className="marker text-navy">VERSION A — CUSTOM ROM</span>
              <h3 className="mt-2 text-[1.25rem]">النسخة المدمجة في صورة النظام</h3>
              <ul className="mt-4 space-y-3 text-[0.9rem] leading-7 text-ink-2">
                <li className="flex gap-2">
                  <span className="text-navy">●</span>
                  التطبيق جزء من الصورة عبر <code className="font-mono text-[0.8em]">PRODUCT_PACKAGES</code>.
                </li>
                <li className="flex gap-2">
                  <span className="text-navy">●</span>
                  يبقى بعد إعادة ضبط المصنع ويعود للعمل في الإقلاع التالي.
                </li>
                <li className="flex gap-2">
                  <span className="text-navy">●</span>
                  موقّع بمفتاح المنصة → مزايا <code className="font-mono text-[0.8em]" dir="ltr">signature|privileged</code> كاملة.
                </li>
                <li className="flex gap-2">
                  <span className="text-signal">—</span>
                  <span className="text-signal">شرط واحد:</span> قسم النظام لم يُستبدل بآخر.
                </li>
              </ul>
            </div>
          </Reveal>

          <Reveal delay={110}>
            <div className="sheet h-full p-5">
              <span className="marker">VERSION B — COMPATIBLE DEVICES</span>
              <h3 className="mt-2 text-[1.25rem]">النسخة المستقلة للأجهزة المتوافقة</h3>
              <ul className="mt-4 space-y-3 text-[0.9rem] leading-7 text-ink-2">
                <li className="flex gap-2">
                  <span className="text-navy">●</span>
                  Device Owner عبر <code className="font-mono text-[0.8em]" dir="ltr">dpm set-device-owner</code> — يبقى بعد الإقلاع.
                </li>
                <li className="flex gap-2">
                  <span className="text-warm">◐</span>
                  يمنع إلغاء التثبيت ويقيّد الإعدادات الحساسة.
                </li>
                <li className="flex gap-2">
                  <span className="text-signal">○</span>
                  <span className="text-signal">يزول مع إعادة ضبط المصنع</span> لأنه مخزّن في /data.
                </li>
                <li className="flex gap-2">
                  <span className="text-signal">○</span>
                  لا يمنح عزلاً بلا أثر مرئي ولا اعتراض لقفل النظام.
                </li>
              </ul>
            </div>
          </Reveal>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <Reveal>
            <div className="sheet overflow-hidden">
              <img
                src="images/bench.jpg"
                alt="هاتف اختبار مفكوك على طاولة عمل"
                className="h-52 w-full object-cover"
                loading="lazy"
              />
              <div className="border-t border-ink/15 p-4">
                <p className="marker">TEST BENCH</p>
                <p className="mt-1.5 text-[0.87rem] leading-7 text-ink-2">
                  الخطوة الأولى ليست بناء صورة، بل جعل قسم النظام قابلاً للكتابة على محاكي ودفع
                  التطبيق مع قائمة السماح. الإجراء كامل في الملف السابع من القسم السابق.
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={110}>
            <div className="sheet p-5">
              <span className="marker text-signal">ANTI-TAMPER LAYERS</span>
              <h3 className="mt-2 text-[1.15rem]">أربع طبقات ضد التعطيل</h3>
              <ol className="mt-4 divide-y divide-ink/10">
                {[
                  ["القراءة فقط للقسم", "dm-verity تجعل أي تعديل يحتاج root وإعادة إقلاع و adb disable-verity صريح."],
                  ["قائمة السماح", "مفقودة = سقوط المزايا أو منع الإقلاع على بناء يفرضها."],
                  ["مالك الجهاز", "setUninstallBlocked + DISALLOW_UNINSTALL_APPS و DISALLOW_FACTORY_RESET و DISALLOW_SAFE_BOOT."],
                  ["السجل المشفَّر", "سلسلة تجزئة تكشف أي حذف أو تعديل لاحق — مع مرآة خارج الجهاز."],
                ].map(([t, d], i) => (
                  <li key={t} className="flex gap-4 py-3">
                    <span className="font-mono text-[0.7rem] text-signal">L{i + 1}</span>
                    <div>
                      <p className="text-[0.95rem]">{t}</p>
                      <p className="mt-1 text-[0.85rem] leading-7 text-warm">{d}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="mt-4 border-t border-ink/10 pt-3 text-[0.83rem] leading-7 text-warm">
                ملاحظة صريحة: لا يوجد في الكود الحالي أي من هذه الطبقات الأربع. الأربعة موصوفة هنا
                كخطة لا كإنجاز.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      <section>
        <SectionHead
          n="03.3"
          en="REMAINING SUBSYSTEMS"
          ar="بقية المعمارية: الموقع، السجل، المزامنة، الذكاء"
          lead={
            <>
              ما تحقق في المستودع، وما يلزم لكل بقعة من البقايا — بالتمييز الصريح بين المنفَّذ
              والجزئي والمفقود.
            </>
          }
        />

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {SUBSYSTEMS.map((s, i) => (
            <Reveal key={s.icon} delay={i * 70}>
              <article className="sheet h-full p-5">
                <div className="flex items-center justify-between">
                  <span className="marker text-signal">{s.icon}</span>
                  <Chip
                    tone={s.status === "done" ? "done" : s.status === "partial" ? "partial" : "missing"}
                  >
                    {s.status === "done" ? "منفَّذ" : s.status === "partial" ? "جزئي" : "غير منفَّذ"}
                  </Chip>
                </div>
                <h3 className="mt-2 text-[1.1rem]">{s.ar}</h3>
                <p className="mt-3 text-[0.88rem] leading-7 text-ink-2">
                  <span className="marker me-1.5">اليوم</span>
                  {s.today}
                </p>
                <p className="mt-3 border-t border-ink/10 pt-3 text-[0.88rem] leading-7 text-warm">
                  <span className="marker me-1.5">اللزم</span>
                  {s.need}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>
    </div>
  );
}
