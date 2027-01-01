/* eslint-disable @next/next/no-img-element */
import { db } from "@/db";
import { findings, roadmapItems, testResults } from "@/db/schema";
import { asc, count, eq } from "drizzle-orm";
import { ensureSeeded } from "@/lib/seed";
import { Reveal } from "@/components/reveal";
import { Chip, SectionHead, Stat, Callout } from "@/components/bits";

export const dynamic = "force-dynamic";

const MATRIX: { cap: string; cells: (0 | 1 | 2)[] }[] = [
  { cap: "البقاء بعد إعادة ضبط المصنع", cells: [0, 0, 2, 2] },
  { cap: "بقاء التطبيق بعد إعادة الإقلاع", cells: [0, 2, 2, 2] },
  { cap: "منع إلغاء التثبيت والتعطيل", cells: [0, 2, 1, 2] },
  { cap: "عزل شبكة التطبيقات بلا أثر مرئي", cells: [0, 1, 2, 2] },
  { cap: "منح مزايا signature | privileged", cells: [0, 0, 2, 2] },
  { cap: "إخفاء إشعارات التطبيقات", cells: [0, 0, 1, 2] },
  { cap: "إخفاء أيقونة مؤشر الشبكة أو VPN", cells: [0, 0, 0, 2] },
  { cap: "اعتراض كلمة مرور قفل النظام", cells: [0, 0, 0, 2] },
  { cap: "تجاوز قيود الخدمات الأمامية", cells: [0, 1, 2, 2] },
];

const LAYERS = [
  { n: "L1", ar: "تطبيق عادي", en: "APK" },
  { n: "L2", ar: "مالك الجهاز", en: "DEVICE OWNER" },
  { n: "L3", ar: "تطبيق مميز موقّع", en: "PRIV-APP" },
  { n: "L4", ar: "تعديل AOSP", en: "ROM PATCH" },
];

const MODULES: { path: string; ar: string; state: "done" | "partial" | "none" }[] = [
  { path: "security/PasswordHashing.kt", ar: "PBKDF2-HMAC-SHA256 بـ 100 ألف تكرار ومقارنة ثابتة الزمن", state: "done" },
  { path: "security/SecurityManager.kt", ar: "تفضيلات مشفرة AES256-GCM ومفتاح قاعدة بيانات 32 بايت", state: "done" },
  { path: "security/DuressPasswordManager.kt", ar: "قرار الحقيقة والاستغاثة وعلمة duress_mode_active", state: "partial" },
  { path: "security/AuditLog.kt", ar: "سجل تدقيق داخل التفضيلات المشفرة", state: "done" },
  { path: "data/* (3 كيانات + 3 DAOs)", ar: "Room فوق SQLCipher — أفراد، طوارئ، طابور مزامنة", state: "done" },
  { path: "location/CompassManager.kt", ar: "بوصلة عبر Rotation Vector مع احترام الصلاحية", state: "done" },
  { path: "bluetooth/BluetoothManager.kt", ar: "حالة واسم وعنوان بلوتوث مع فحص الصلاحية", state: "done" },
  { path: "location/LocationManager.kt", ar: "آخر موقع معروف — بلا حفظ أو تحديث حي", state: "partial" },
  { path: "location/EmergencyLocationService.kt", ar: "هيكل خدمة أمامية — بلا تحديثات موقع بعد", state: "partial" },
  { path: "emergency/EmergencyManager.kt", ar: "مسار طوارئ أولي: يسجّل ويرفع العلامة فقط", state: "partial" },
  { path: "audio/AudioRecorderManager.kt", ar: "تسجيل AAC — غير مشفر وغير مربوط بالواجهة", state: "partial" },
  { path: "sync/SyncManager.kt", ar: "طابور مزامنة — هيكل فارغ بلا إرسال فعلي", state: "none" },
];

const NOT_DONE = [
  "شاشة الإعداد الأولي وشاشة القفل وربطهما بكلمتَي المرور",
  "أي إرسال استغاثة حقيقي — SMS أو إنترنت أو بلوتوث",
  "اقتران الأجهزة الموثوقة وتوقيع الرسائل وتدوير المفاتيح",
  "مزامنة فعلية عبر الشبكة أو ما دونها",
  "تشفير ملفات الصوت والصور نفسها",
  "Device Owner أو Device Admin Receiver — غير موجود في الكود",
  "عزل شبكة التطبيقات وإخفاء الإشعارات على مستوى النظام",
  "أي تعديل على Android أو صورة نظام",
];

function CellMark({ v }: { v: 0 | 1 | 2 }) {
  if (v === 2) return <span className="text-navy" title="ممكن">●</span>;
  if (v === 1) return <span className="text-warm" title="جزئي">◐</span>;
  return <span className="text-signal" title="مستحيل">○</span>;
}

export default async function HomePage() {
  await ensureSeeded();

  const [findingRows, roadmapRows, testRows, [{ c: findingCount }], [{ c: passCount }]] =
    await Promise.all([
      db.select().from(findings).orderBy(asc(findings.sortOrder)),
      db.select().from(roadmapItems).orderBy(asc(roadmapItems.sortOrder)),
      db.select().from(testResults).orderBy(asc(testResults.id)),
      db.select({ c: count() }).from(findings),
      db.select({ c: count() }).from(testResults).where(eq(testResults.result, "pass")),
    ]);

  const notRun = testRows.filter((t) => t.result === "not_run").length;
  const nextItems = roadmapRows.filter((r) => r.status === "next");
  const doneCount = roadmapRows.filter((r) => r.status === "done").length;

  return (
    <>
      {/* ================= HERO ================= */}
      <section className="relative isolate overflow-hidden border-b border-ink/15">
        <img
          src="images/hero.jpg"
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full object-cover object-left opacity-90"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to left, rgba(242,237,228,0.97) 0%, rgba(242,237,228,0.93) 42%, rgba(242,237,228,0.35) 78%, rgba(242,237,228,0.1) 100%)",
          }}
        />
        <div className="relative mx-auto max-w-6xl px-6 py-16 md:px-10 md:py-24">
          <Reveal>
            <p className="marker text-signal">ENGINEERING DOSSIER / 01</p>
            <h1 className="mt-4 max-w-[16ch] text-[2.6rem] leading-[1.05] tracking-tight md:text-[4.4rem]">
              نظام حماية عائلي بمفتاحين
            </h1>
            <p className="mt-5 max-w-xl text-[1rem] leading-8 text-ink-2 md:text-[1.12rem]">
              قراءة كاملة لمستودع <span dir="ltr" className="font-mono text-navy">Family-Rescue-AI</span>{" "}
              بناءً على ملفاته الفعلية، ثم خطة هندسية مبنية على مراجع رسمية لتحويله من تطبيق عادي
              إلى نظام مدمج يعمل على مستوى Android نفسه.
            </p>
            <div className="mt-8 flex flex-wrap gap-2">
              <Chip tone="done">assembleDebug ناجح</Chip>
              <Chip tone="partial">لا جهاز أو محاكي بعد</Chip>
              <Chip tone="missing">صفر تعديلات AOSP</Chip>
              <Chip tone="neutral">وثائق بالعربية</Chip>
            </div>
          </Reveal>

          <Reveal delay={140}>
            <div className="mt-14 grid max-w-3xl grid-cols-2 gap-x-8 gap-y-8 md:grid-cols-4">
              <Stat value={findingCount} label="نتيجة بحث موثقة بمصدر" />
              <Stat value={`${passCount}`} label="اختبار نُفّذ فعلاً ونجح" tone="navy" />
              <Stat value={`${notRun}`} label="اختبار مُسجَّل كغير منفَّذ" tone="signal" />
              <Stat value={`${doneCount}/${roadmapRows.length}`} label="مهمة مكتملة في خارطة الطريق" />
            </div>
          </Reveal>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-24 px-6 py-16 md:px-10 md:py-24">
        {/* ================= قراءة المستودع ================= */}
        <section>
          <SectionHead
            n="01.1"
            en="WHAT THE REPO ACTUALLY CONTAINS"
            ar="ما الذي في المستودع فعلاً"
            lead={
              <>
                قرأت كل ملفات المستودع: الوثائق الستّ، وملف <code className="text-navy">AndroidManifest.xml</code>،
                وأربعة عشر ملف Kotlin، وملفات Gradle و wrapper. النتيجة:{" "}
                <strong>تطبيق Android عادي يعمل ويُبنى</strong>، وليس نظام حماية بعد. هذا الفرق هو
                جوهر الخطة التالية.
              </>
            }
          />

          <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <Reveal>
              <div className="sheet overflow-hidden">
                <div className="border-b border-ink/15 bg-paper-2/70 px-4 py-2.5">
                  <span className="marker">MODULE INVENTORY</span>
                </div>
                <ul className="divide-y divide-ink/10">
                  {MODULES.map((m) => (
                    <li key={m.path} className="flex items-start gap-4 px-4 py-3">
                      <span className="mt-1.5 w-2 shrink-0">
                        <span
                          className={`block h-2 w-2 ${
                            m.state === "done"
                              ? "bg-navy"
                              : m.state === "partial"
                                ? "bg-warm"
                                : "bg-signal"
                          }`}
                        />
                      </span>
                      <div className="min-w-0 flex-1">
                        <code className="block break-all font-mono text-[0.72rem] text-navy" dir="ltr">
                          {m.path}
                        </code>
                        <p className="mt-1 text-[0.87rem] leading-6 text-ink-2">{m.ar}</p>
                      </div>
                      <Chip
                        tone={m.state === "done" ? "done" : m.state === "partial" ? "partial" : "missing"}
                      >
                        {m.state === "done" ? "منفّذ" : m.state === "partial" ? "جزئي" : "فارغ"}
                      </Chip>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>

            <Reveal delay={120}>
              <div className="space-y-5">
                <Callout tone="signal" title="غير منفَّذ — بلا لفّ">
                  <ul className="space-y-2">
                    {NOT_DONE.map((item) => (
                      <li key={item} className="flex gap-2">
                        <span className="text-signal">—</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </Callout>
                <Callout tone="navy" title="نقطة الاستئناف التالية">
                  أول مهمة عملية هي شاشة الإعداد الأولي التي تنشئ كلمتَي المرور وتشبكهما بـ{" "}
                  <code className="font-mono text-[0.8em]">DuressPasswordManager</code>، ثم اختبار
                  قرار التحقق على محاكي. تُنجزان معاً لأن الثانية اختبار للأولى.
                </Callout>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ================= مصفوفة القدرات ================= */}
        <section>
          <SectionHead
            n="01.2"
            en="CAPABILITY MATRIX"
            ar="أي طبقة تنجز أي وظيفة"
            lead={
              <>
                الأعمدة أربعة مستويات تصاعدية من الصلاحيات، والصفوف الوظائف المطلوبة. القراءة الصريحة
                لهذه الجدول هي ما يمنع وصف تطبيق عادي بأنه حل حماية مكتمل.
              </>
            }
          />

          <Reveal>
            <div className="sheet scroll-x mt-8 overflow-x-auto">
              <table className="w-full min-w-[46rem] border-collapse text-right">
                <thead>
                  <tr className="border-b border-ink/20 bg-paper-2/70">
                    <th className="px-4 py-3 marker font-normal">CAPABILITY</th>
                    {LAYERS.map((l) => (
                      <th key={l.n} className="px-4 py-3 text-center">
                        <span className="block font-mono text-[0.62rem] text-signal">{l.n}</span>
                        <span className="mt-1 block text-[0.85rem] font-medium">{l.ar}</span>
                        <span className="marker mt-0.5 block text-[0.52rem]">{l.en}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {MATRIX.map((row, i) => (
                    <tr key={row.cap} className={i % 2 ? "bg-ink/[0.02]" : ""}>
                      <td className="border-b border-ink/10 px-4 py-3 text-[0.9rem] leading-6">
                        {row.cap}
                      </td>
                      {row.cells.map((c, j) => (
                        <td key={j} className="border-b border-ink/10 px-4 py-3 text-center text-lg">
                          <CellMark v={c} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex flex-wrap gap-5 px-4 py-3 text-[0.78rem] text-warm">
                <span className="text-navy">● ممكن</span>
                <span>◐ جزئي</span>
                <span className="text-signal">○ مستحيل من هذه الطبقة</span>
              </div>
            </div>
          </Reveal>
        </section>

        {/* ================= خلاصة البحث ================= */}
        <section>
          <SectionHead
            n="01.3"
            en="RESEARCH FINDINGS"
            ar="خلاصة البحث، بمصادرها"
            lead={
              <>
                أحد عشر نتيجة وصلت كلها من مراجع رسمية أو من كود مصدري أو من مشاريع منفَّذة. كل
                نتيجة تحمل درجة ثقة صريحة: ما لم يُتحقق منه محلياً يُكتب بأنه مرجح.
              </>
            }
          />

          <div className="mt-8 space-y-4">
            {findingRows.map((f, i) => (
              <Reveal key={f.slug} delay={Math.min(i * 45, 320)}>
                <article className="sheet grid gap-4 p-5 md:grid-cols-[minmax(0,1fr)_auto]">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="marker text-signal">{f.category}</span>
                      <Chip
                        tone={
                          f.confidence === "متحقق من المصدر"
                            ? "done"
                            : f.confidence === "مرجح"
                              ? "partial"
                              : "missing"
                        }
                      >
                        {f.confidence}
                      </Chip>
                    </div>
                    <h3 className="mt-2 text-[1.12rem] leading-7">{f.title}</h3>
                    <p className="mt-2 text-[0.92rem] leading-7 text-ink-2">{f.summary}</p>
                    <p className="mt-3 border-t border-ink/10 pt-3 text-[0.85rem] leading-7 text-warm">
                      {f.detail}
                    </p>
                    {f.sourceUrl ? (
                      <a
                        href={f.sourceUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="mt-3 inline-flex items-center gap-2 font-mono text-[0.7rem] text-navy underline decoration-navy/30 underline-offset-4 hover:text-signal"
                      >
                        ↗ {f.sourceLabel}
                      </a>
                    ) : null}
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
