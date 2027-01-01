import { db } from "@/db";
import { simEvents } from "@/db/schema";
import { asc, desc } from "drizzle-orm";
import { ensureSeeded } from "@/lib/seed";
import { Reveal } from "@/components/reveal";
import { Chip, SectionHead, Callout } from "@/components/bits";
import { Simulator } from "@/components/simulator";

export const dynamic = "force-dynamic";

const COMMANDS: { cmd: string; real: string; layer: string; tone: "done" | "partial" | "missing" }[] = [
  { cmd: "طلب إيقاف الإنترنت", real: "عزل UID لجميع التطبيقات، واستثناء قناة الطوارئ بسياسة ALLOW", layer: "priv-app / AOSP", tone: "missing" },
  { cmd: "طلب إيقاف تشغيل الجهاز", real: "استجابة ظاهرية من الإيقاف، وخدمات الطوارئ تبقى عاملة", layer: "AOSP", tone: "missing" },
  { cmd: "طلب إلغاء تثبيت التطبيق", real: "setUninstallBlocked + التطبيق داخل قسم النظام", layer: "priv-app", tone: "partial" },
  { cmd: "طلب تعطيل الخدمات من الإعدادات", real: "إخفاء الصفحات الحساسة أو منع تغييرها", layer: "AOSP", tone: "missing" },
  { cmd: "طلب قراءة سجلات الطوارئ", real: "قاعدة SQLCipher بمفتاح لا يُعرض في الواجهة", layer: "منفَّذ اليوم", tone: "done" },
  { cmd: "طلب إيقاف تحديد الموقع", real: "استمرار خدمة الموقع الأمامية وتحديث آخر موقع", layer: "منفَّذ جزئياً", tone: "partial" },
  { cmd: "طلب تعطيل Bluetooth", real: "استمرار المسح عن الأجهزة الموثوقة وإخفاء المؤشر", layer: "AOSP", tone: "missing" },
  { cmd: "طلب إعادة ضبط المصنع", real: "التطبيق يبقى في قسم النظام ويعود للعمل في الإقلاع التالي", layer: "priv-app", tone: "partial" },
];

const RULES = [
  {
    n: "R1",
    t: "فحص خانة الاستغاثة يسبق فحص الخانة الحقيقية",
    d: "ترتيب المقارنة يُثبَّت في الكود لا في الإعدادات. أي تصادم بين الخانتين يُحسم لصالح الاستغاثة.",
  },
  {
    n: "R2",
    t: "استجابة متطابقة وبنفس الزمن",
    d: "خانتان تُعيدان نفس شكل الاستجابة وبنفس زمن التنفيذ. المقارنة ثابتة الزمن موجودة أصلاً في PasswordHashing.kt ويجب ألا يُستثنى منها فحص الخانتين.",
  },
  {
    n: "R3",
    t: "لا أثر في الواجهة ولا في الملفات",
    d: "لا إعداد ولا اسم ملف ولا سجل ولا حجم ملف يشير إلى وجود خانة ثانية. ملفا الخانتين بحجم وشكل متساويين.",
  },
  {
    n: "R4",
    t: "العلامة تُرفع في النظام لا في واجهة التطبيق",
    d: "علمة duress_mode_active داخل التطبيق لا تكفي: من يسيطر على الجهاز لا يرى شاشة التطبيق. العلامة المعقولة في SystemProperties أو في حالة خدمة النظام.",
  },
  {
    n: "R5",
    t: "لا يُعلَن نجاح العزل قبل قياسه",
    d: "الرسالة الظاهرة تُرسل بعد التحقق من السياسة المطبَّقة فعلاً عبر dumpsys أو قياس باقة حقيقية عبر القناة الطوارئ.",
  },
];

function StateMachine() {
  const box = "fill-none stroke-[1.6]";
  return (
    <div className="sheet scroll-x overflow-x-auto p-4">
      <svg
        viewBox="0 0 1120 440"
        role="img"
        aria-label="مخطط آلة حالة قرار كلمتي المرور: تُفحص خانة الاستغاثة أولاً"
        className="h-auto w-full min-w-[46rem]"
        direction="rtl"
      >
        <title>آلة حالة قرار كلمتي المرور</title>

        {/* المدخل */}
        <g>
          <rect x="460" y="18" width="200" height="58" className={`${box} stroke-ink`} fill="#f7f4ee" />
          <text x="560" y="44" textAnchor="middle" className="fill-ink text-[15px]" fontFamily="var(--font-display)">
            إدخال كلمة المرور
          </text>
          <text x="560" y="64" textAnchor="middle" className="fill-[#8a8073] text-[11px]" fontFamily="var(--font-mono)">
            LOCK SETTINGS / APP LOCK
          </text>
        </g>

        <path d="M560 76 L560 116" className="stroke-ink" strokeWidth="1.6" markerEnd="url(#ar)" />

        {/* فحص الاستغاثة */}
        <g>
          <rect x="440" y="118" width="240" height="62" className={`${box} stroke-signal`} fill="#fbf1f1" />
          <text x="560" y="145" textAnchor="middle" className="fill-signal text-[15px]" fontFamily="var(--font-display)">
            فحص خانة الاستغاثة أولاً
          </text>
          <text x="560" y="166" textAnchor="middle" className="fill-[#8a8073] text-[11px]" fontFamily="var(--font-mono)">
            matchesDuressSlot()
          </text>
        </g>

        {/* فرع الاستغاثة */}
        <path d="M680 149 L920 149 L920 226" className="stroke-signal" strokeWidth="1.6" markerEnd="url(#arR)" />
        <text x="740" y="140" className="fill-signal text-[12px]" fontFamily="var(--font-mono)" direction="rtl">
          نعم
        </text>

        <g>
          <rect x="790" y="230" width="260" height="86" className={`${box} stroke-signal`} fill="#f8e9e9" />
          <text x="920" y="262" textAnchor="middle" className="fill-signal text-[15px]" fontFamily="var(--font-display)">
            رفع العلامة + استجابة نجاح
          </text>
          <text x="920" y="286" textAnchor="middle" className="fill-ink text-[12.5px]" fontFamily="var(--font-body)">
            وضع الاستغاثة السري
          </text>
          <text x="920" y="306" textAnchor="middle" className="fill-[#8a8073] text-[10.5px]" fontFamily="var(--font-mono)" direction="ltr">
            duress_active=1
          </text>
        </g>

        {/* فرع الحقيقة */}
        <path d="M440 149 L200 149 L200 226" className="stroke-navy" strokeWidth="1.6" markerEnd="url(#arN)" />
        <text x="300" y="140" className="fill-navy text-[12px]" fontFamily="var(--font-mono)" direction="rtl">
          لا
        </text>

        <g>
          <rect x="70" y="230" width="260" height="70" className={`${box} stroke-navy`} fill="#eef1f5" />
          <text x="200" y="260" textAnchor="middle" className="fill-navy text-[15px]" fontFamily="var(--font-display)">
            فحص الخانة الحقيقية
          </text>
          <text x="200" y="282" textAnchor="middle" className="fill-[#8a8073] text-[11px]" fontFamily="var(--font-mono)">
            verifyPassword(normal)
          </text>
        </g>

        <path d="M200 300 L200 344" className="stroke-navy" strokeWidth="1.6" markerEnd="url(#arN)" />
        <text x="216" y="328" className="fill-navy text-[12px]" fontFamily="var(--font-mono)" direction="rtl">
          نعم
        </text>

        <g>
          <rect x="70" y="348" width="260" height="70" className={`${box} stroke-navy`} fill="#eef1f5" />
          <text x="200" y="378" textAnchor="middle" className="fill-navy text-[15px]" fontFamily="var(--font-display)">
            وضع حقيقي — تنفيذ فعلي
          </text>
          <text x="200" y="400" textAnchor="middle" className="fill-[#8a8073] text-[11px]" fontFamily="var(--font-mono)" direction="ltr">
            duress_active=0
          </text>
        </g>

        <path d="M330 265 L560 265 L560 344" className="stroke-warm" strokeWidth="1.4" strokeDasharray="5 4" markerEnd="url(#arW)" />
        <text x="400" y="256" className="fill-[#8a8073] text-[12px]" fontFamily="var(--font-mono)" direction="rtl">
          لا
        </text>

        <g>
          <rect x="460" y="348" width="200" height="70" className={`${box} stroke-warm`} fill="#f2ede4" />
          <text x="560" y="378" textAnchor="middle" className="fill-ink text-[15px]" fontFamily="var(--font-display)">
            رفض + عدّاد محاولات
          </text>
          <text x="560" y="400" textAnchor="middle" className="fill-[#8a8073] text-[11px]" fontFamily="var(--font-mono)" direction="ltr">
            ATTEMPT n / 5
          </text>
        </g>

        <defs>
          <marker id="ar" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto">
            <path d="M0,0 L9,4.5 L0,9 z" fill="#14110e" />
          </marker>
          <marker id="arR" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto">
            <path d="M0,0 L9,4.5 L0,9 z" fill="#c1272d" />
          </marker>
          <marker id="arN" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto">
            <path d="M0,0 L9,4.5 L0,9 z" fill="#1b3a5c" />
          </marker>
          <marker id="arW" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto">
            <path d="M0,0 L9,4.5 L0,9 z" fill="#8a8073" />
          </marker>
        </defs>
      </svg>
    </div>
  );
}

export default async function DuressPage() {
  await ensureSeeded();

  let events: { id: number; keyType: string; facade: string; createdAt: string }[] = [];
  try {
    const rows = await db
      .select()
      .from(simEvents)
      .orderBy(desc(simEvents.id))
      .limit(12);
    events = rows
      .map((r) => ({
        id: r.id,
        keyType: r.keyType,
        facade: r.facade,
        createdAt: r.createdAt?.toISOString() ?? new Date().toISOString(),
      }))
      .reverse();
  } catch {
    events = [];
  }

  return (
    <div className="mx-auto max-w-6xl space-y-24 px-6 py-14 md:px-10 md:py-20">
      <section>
        <SectionHead
          n="02"
          en="THE TWIN-KEY MECHANISM"
          ar="كلمة مرور الاستغاثة"
          lead={
            <>
              أهم ابتكار في المشروع: كلمتان لا تُميَّز إحداهما عن الأخرى من الخارج. المفتاح الحقيقي
              يُنفّذ، والمفتاح الثاني يُظهر نجاحاً كاملاً ويُبقي القنوات المحمية حيّة. الفكرة صحيحة
              هندسياً، لكن تنفيذها يقع بالكامل خارج تطبيق عادي — وهذا ما توضحه الأقسام التالية.
            </>
          }
        />

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {[
            { k: "مفتاح الحقيقة", en: "TRUE", d: "الجهاز يعمل بصورة طبيعية، وكل أمر يُنفَّذ فعلاً.", tone: "navy" },
            { k: "مفتاح الاستغاثة", en: "DURESS", d: "نفس الواجهة، أوامر ظاهرية منفَّذة، وقنوات الطوارئ تبقى حيّة.", tone: "signal" },
            { k: "أي كلمة أخرى", en: "WRONG", d: "رفض مع عدّاد محاولات، بلا أي إشارة إلى وجود مفتاح ثانٍ.", tone: "warm" },
          ].map((c, i) => (
            <Reveal key={c.en} delay={i * 90}>
              <div
                className={`sheet h-full p-5 ${
                  c.tone === "signal" ? "border-signal/35" : c.tone === "navy" ? "border-navy/35" : ""
                }`}
              >
                <span
                  className={`marker ${
                    c.tone === "signal" ? "text-signal" : c.tone === "navy" ? "text-navy" : ""
                  }`}
                >
                  {c.en}
                </span>
                <h3 className="mt-2 text-[1.2rem]">{c.k}</h3>
                <p className="mt-2 text-[0.9rem] leading-7 text-ink-2">{c.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section>
        <SectionHead
          n="02.1"
          en="DECISION STATE MACHINE"
          ar="آلة حالة القرار"
          lead={
            <>
              الفرع الأحمر هو وضع الاستغاثة، والأزرر هو الوضع الحقيقي. ملاحظتان على المخطط: الفرع
              الأحمر يُعيد <em>نفس</em> استجابة النجاح لا استجابة مختلفة، وشفرة الرفض في الأسفل
              متساوية الزمن ولا تكشف أي شيء عن الخانتين.
            </>
          }
        />
        <Reveal>
          <div className="mt-8">
            <StateMachine />
          </div>
        </Reveal>
      </section>

      <section>
        <SectionHead
          n="02.2"
          en="LIVE SIMULATOR"
          ar="المحاكاة: الواجهة مقابل الحقيقة"
          lead={
            <>
              جرّب المفتاحين. اللوحة اليمنى ما يراه من يسيطر على الجهاز، واليسرى ما يحدث على مستوى
              النظام فعلاً. غيّر آلية العزل لترى كيف ينهار الواجهة الظاهرية حين تعتمد على تطبيق عادي.
            </>
          }
        />
        <div className="mt-8">
          <Simulator initialEvents={events} />
        </div>
      </section>

      <section>
        <SectionHead
          n="02.3"
          en="WHAT EACH ORDER REALLY NEEDS"
          ar="ما الذي يحتاجه كل أمر فعلاً"
          lead={
            <>
              هذا الجدول هو ميزان الأمانة للمشروع: كل صف يقول ماذا يجب أن يحدث تحت السطح، وأي طبقة
              صلاحيات تلزم لذلك.
            </>
          }
        />

        <Reveal>
          <div className="sheet scroll-x mt-8 overflow-x-auto">
            <table className="w-full min-w-[44rem] border-collapse text-right">
              <thead>
                <tr className="border-b border-ink/20 bg-paper-2/70">
                  <th className="px-4 py-3 marker font-normal">ORDER</th>
                  <th className="px-4 py-3 marker font-normal">WHAT MUST ACTUALLY HAPPEN</th>
                  <th className="px-4 py-3 marker font-normal">LAYER</th>
                </tr>
              </thead>
              <tbody>
                {COMMANDS.map((c, i) => (
                  <tr key={c.cmd} className={i % 2 ? "bg-ink/[0.02]" : ""}>
                    <td className="border-b border-ink/10 px-4 py-3 text-[0.92rem] font-medium">
                      {c.cmd}
                    </td>
                    <td className="border-b border-ink/10 px-4 py-3 text-[0.88rem] leading-7 text-ink-2">
                      {c.real}
                    </td>
                    <td className="border-b border-ink/10 px-4 py-3 whitespace-nowrap">
                      <Chip tone={c.tone}>{c.layer}</Chip>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>
      </section>

      <section>
        <SectionHead
          n="02.4"
          en="NON-NEGOTIABLE RULES"
          ar="قواعد لا يُساوم عليها"
          lead={
            <>
              خمس قواعد تُستخرج من مشاريع منفَّذة فعلاً ومن طبيعة القياس على الجهاز. إهمال أي منها
              يجعل المعتدي قادراً على كشف الوضع بفحص بسيط.
            </>
          }
        />

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <Reveal>
            <ol className="sheet divide-y divide-ink/10">
              {RULES.map((r) => (
                <li key={r.n} className="flex gap-4 p-4">
                  <span className="font-mono text-[0.7rem] text-signal">{r.n}</span>
                  <div>
                    <p className="text-[0.98rem] leading-7">{r.t}</p>
                    <p className="mt-1 text-[0.85rem] leading-7 text-warm">{r.d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Reveal>

          <Reveal delay={110}>
            <div className="space-y-5">
              <div className="sheet overflow-hidden">
                <img
                  src="images/switch.jpg"
                  alt="مفتاح طوارئ أحمر بغطاء حماية مرفوع"
                  className="h-56 w-full object-cover"
                  loading="lazy"
                />
                <div className="border-t border-ink/15 p-4">
                  <p className="marker">GUARDED SWITCH</p>
                  <p className="mt-1.5 text-[0.88rem] leading-7 text-ink-2">
                    الغطاء الأحمر ليس زينة: وضع الاستغاثة يجب أن يكون قراراً واحداً لا تُظهره أي
                    واجهة، وينفَّذ دفعة واحدة على كل الطبقات.
                  </p>
                </div>
              </div>

              <Callout tone="signal" title="حالة اليوم — بلا تجميل">
                <code className="font-mono text-[0.8em]" dir="ltr">DuressPasswordManager.kt</code>{" "}
                يُرجع القرار ويرفع علامة داخل تفضيلات التطبيق فقط. لا عزل شبكة، لا إخفاء إشعارات،
                لا اعتراض لقفل النظام. المفاتيح التجريبية في المحاكاة أعلاه تعمل لأنها نمذجة داخل
                الصفحة، لا لأن الكود الأصلي يفعل ذلك.
              </Callout>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
