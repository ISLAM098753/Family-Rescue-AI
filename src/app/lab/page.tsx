/* eslint-disable @next/next/no-img-element */
import { db } from "@/db";
import { roadmapItems, testResults } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { ensureSeeded } from "@/lib/seed";
import { Reveal } from "@/components/reveal";
import { Chip, SectionHead, Stat, Callout } from "@/components/bits";

export const dynamic = "force-dynamic";

const OPTIONS = [
  {
    id: "A",
    ar: "محاكي Android بقسم قابل للكتابة",
    how: "emulator -writable-system + adb root/remount + توقيع بمفتاح المنصة",
    disk: "‎~12 غيغا",
    ram: "4–8 غيغا",
    win10: "متاح",
    verdict: "done" as const,
    note: "الأخف والأسرع. يغطي الدرجات 1–4 من السلّم كاملة، ويسمح باختبار priv-app و Device Owner وقائمة السماح دون أي بناء. صور google_apis تقبل adb root، وصور google_apis_playstore لا تقبله.",
  },
  {
    id: "B",
    ar: "WSL2 على Windows 10 + Cuttlefish",
    how: "KVM داخل WSL2 ثم launch_cvd",
    disk: "‎400+ غيغا",
    ram: "64 غيغا رسمياً",
    win10: "غير موثوق",
    verdict: "missing" as const,
    note: "Cuttlefish يتطلب /dev/kvm. تفعيل nestedVirtualization على ويندوز 10 لا يكفي لأن خدمة HCS لا تُرجع استعلام قدرات المعالج، والإصلاح معلّق كطلب سحب (WSL #41914) ويحتاج بناء WSL غير موقّع. على ويندوز 11 يُفعَّل بالافتراضي.",
  },
  {
    id: "C",
    ar: "شجرة AOSP كاملة على WSL2",
    how: "repo sync ثم lunch ثم m",
    disk: "‎400 غيغا (250 + 150)",
    ram: "64 غيغا حد أدنى رسمي",
    win10: "ممكن مادياً",
    verdict: "partial" as const,
    note: "تجربة منشورة نجحت على 16 غيغا مع 32 غيغا swap في نحو 8 ساعات للبناء الأول مقابل 6 ساعات على 64 غيغا. البناء المجزّأ لا يُغني عن مزامنة الشجرة كاملة أولاً — أي أنه لا يوجد طريق قصير إلى تعديل واحد.",
  },
  {
    id: "D",
    ar: "CI أو ماكينة افتراضية سحابية",
    how: "GitHub Actions بقرص كبير أو VM مستأجرة",
    disk: "‎500 غيغا",
    ram: "32–64 غيغا",
    win10: "من ويندوز عبر المتصفح",
    verdict: "done" as const,
    note: "يتجاوز قيود الجهاز المحلي تماماً، وبعض التجارب المنشورة أنجزت بناء صورة كاملة في نحو 45 دقيقة على VM بـ 16 vCPU. الأنسب للمرحلة الأخيرة فقط.",
  },
  {
    id: "E",
    ar: "حزمة ika (LineageOS داخل WSL2)",
    how: "حزم deb/rpm مبنية مسبقاً تُشغّل Cuttlefish عبر WSL",
    disk: "‎~25 غيغا",
    ram: "4+ غيغا",
    win10: "تحتاج nested virt",
    verdict: "partial" as const,
    note: "بديل مفتوح المصدر يشغّل Android 16 كنظام سطح مكتب داخل VM بتسريع GPU. مفيد لفحص سلوك النظام، لكنه لا يمنحك صورة قابلة للتعديل بسهولة مثل المحاكي.",
  },
];

const PLAN = [
  { s: "01", ar: "تجهيز البيئة", cmd: "sdkmanager \"system-images;android-34;google_apis;x86_64\"", note: "صورة تقبل adb root" },
  { s: "02", ar: "إنشاء الجهاز", cmd: "avdmanager create avd -n FamilyRescueApi34 -k system-images;android-34;google_apis;x86_64", note: "جهاز نظيف بلا حسابات — شرط Device Owner" },
  { s: "03", ar: "الإقلاع القابل للكتابة", cmd: "emulator -avd FamilyRescueApi34 -writable-system", note: "لا تُستخدم صورة Play" },
  { s: "04", ar: "فتح القسم", cmd: "adb root && adb disable-verity && adb reboot && adb remount", note: "الترتيب إلزامي" },
  { s: "05", ar: "التوقيع والإيداع", cmd: "apksigner sign --ks platform.keystore app-debug.apk && adb push … /system_ext/priv-app/", note: "chmod 644 إلزامي" },
  { s: "06", ar: "قائمة السماح", cmd: "adb push privapp-permissions-com.familyrescue.xml /system_ext/etc/permissions/", note: "على نفس القسم" },
  { s: "07", ar: "التحقق", cmd: "adb shell dumpsys package com.familyrescue | grep -E \"REBOOT|privateFlags\"", note: "لا يُعلَن نجاح قبلها" },
  { s: "08", ar: "مالك الجهاز", cmd: "adb shell dpm set-device-owner com.familyrescue/.admin.FamilyRescueDeviceAdminReceiver", note: "على جهاز بلا حسابات" },
];

function ResultChip({ result }: { result: string }) {
  if (result === "pass") return <Chip tone="done">نجح — نُفِّذ</Chip>;
  if (result === "fail") return <Chip tone="missing">فشل</Chip>;
  return <Chip tone="partial">لم يُنفَّذ</Chip>;
}

export default async function LabPage() {
  await ensureSeeded();

  const [tests, roadmap] = await Promise.all([
    db.select().from(testResults).orderBy(asc(testResults.id)),
    db.select().from(roadmapItems).orderBy(asc(roadmapItems.sortOrder)),
  ]);

  const passed = tests.filter((t) => t.result === "pass").length;
  const notRun = tests.filter((t) => t.result === "not_run").length;
  const done = roadmap.filter((r) => r.status === "done").length;
  const next = roadmap.filter((r) => r.status === "next");

  const phases = roadmap.reduce<Record<number, { title: string; items: typeof roadmap }>>(
    (acc, item) => {
      (acc[item.phase] ??= { title: item.phaseTitle, items: [] }).items.push(item);
      return acc;
    },
    {},
  );

  return (
    <div className="mx-auto max-w-6xl space-y-24 px-6 py-14 md:px-10 md:py-20">
      <section>
        <SectionHead
          n="04"
          en="WINDOWS 10 BUILD & TEST LAB"
          ar="بيئة البناء والاختبار على Windows 10"
          lead={
            <>
              الخلاصة قبل التفاصيل: <strong>ابدأ بالمحاكي القابل للتعديل</strong>. لا تنزّل مئات
              الجيجابايت قبل أن تُثبِّت أن الدرجات الأولى من السلّم تعمل. البحث أظهر خمسة خيارات
              بجدول تكاليف واضح، والمحفّظة هنا مبنية على أرقام موثقة لا على تقدير.
            </>
          }
        />

        <Reveal>
          <div className="mt-8 grid grid-cols-2 gap-x-8 gap-y-8 md:grid-cols-4">
            <Stat value="12 GB" label="أقل خيار: الماكي + صورة واحدة" tone="navy" />
            <Stat value="400 GB" label="أثقل خيار: شجرة AOSP كاملة" tone="signal" />
            <Stat value={`${passed}`} label="اختبار نُفِّذ ونجح" tone="navy" />
            <Stat value={`${notRun}`} label="اختبار مُسجَّل كغير منفَّذ" tone="signal" />
          </div>
        </Reveal>

        <Reveal>
          <div className="sheet scroll-x mt-10 overflow-x-auto">
            <table className="w-full min-w-[52rem] border-collapse text-right">
              <thead>
                <tr className="border-b border-ink/20 bg-paper-2/70">
                  <th className="px-4 py-3 marker font-normal">OPT</th>
                  <th className="px-4 py-3 marker font-normal">METHOD</th>
                  <th className="px-4 py-3 marker font-normal">DISK</th>
                  <th className="px-4 py-3 marker font-normal">RAM</th>
                  <th className="px-4 py-3 marker font-normal">WIN 10</th>
                  <th className="px-4 py-3 marker font-normal">VERDICT</th>
                </tr>
              </thead>
              <tbody>
                {OPTIONS.map((o, i) => (
                  <tr key={o.id} className={i % 2 ? "bg-ink/[0.02]" : ""}>
                    <td className="border-b border-ink/10 px-4 py-3 align-top font-mono text-sm text-signal">
                      {o.id}
                    </td>
                    <td className="border-b border-ink/10 px-4 py-3 align-top">
                      <p className="text-[0.95rem] font-medium">{o.ar}</p>
                      <code className="mt-1 block font-mono text-[0.7rem] text-navy" dir="ltr">
                        {o.how}
                      </code>
                      <p className="mt-2 max-w-lg text-[0.85rem] leading-7 text-warm">{o.note}</p>
                    </td>
                    <td className="border-b border-ink/10 px-4 py-3 align-top font-mono text-[0.78rem]" dir="ltr">
                      {o.disk}
                    </td>
                    <td className="border-b border-ink/10 px-4 py-3 align-top font-mono text-[0.78rem]" dir="ltr">
                      {o.ram}
                    </td>
                    <td
                      className={`border-b border-ink/10 px-4 py-3 align-top text-[0.85rem] ${
                        o.win10 === "غير موثوق" ? "text-signal" : "text-ink-2"
                      }`}
                    >
                      {o.win10}
                    </td>
                    <td className="border-b border-ink/10 px-4 py-3 align-top">
                      <Chip
                        tone={o.verdict === "done" ? "done" : o.verdict === "partial" ? "partial" : "missing"}
                      >
                        {o.verdict === "done" ? "موصى" : o.verdict === "partial" ? "مشروط" : "مؤجَّل"}
                      </Chip>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>

        <div className="mt-6 grid gap-5 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <Callout tone="signal" title="قرار مبني على البحث لا على الافتراض">
            المسار المعتمد لهذه المرحلة هو الخيار <strong>A</strong> وحده: محاكي بقسم قابل للكتابة
            على ويندوز 10 مباشرة. الخيار <strong>B</strong> مؤجَّل لسبب تقني موثق لا لجهل: KVM داخل
            WSL2 لا يعمل بشكل موثوق على ويندوز 10. الخيار <strong>C</strong> لا يبدأ إلا بعد ثبوت
            أن الدرجات 1–4 من السلّم تعمل وتحتاج تغييرات حقيقية في خدمات النظام.
          </Callout>

          <div className="sheet overflow-hidden">
            <img
              src="images/lab.jpg"
              alt="طاولة عمل هندسية بحاسوب محمول وقرص خارجي"
              className="h-44 w-full object-cover"
              loading="lazy"
            />
            <div className="border-t border-ink/15 p-4">
              <p className="marker">RESOURCE BUDGET</p>
              <p className="mt-1.5 text-[0.86rem] leading-7 text-ink-2">
                قرص خارجي منفصل عن قرص النظام يُبقي شجرة البناء حيّة بعد أي إعادة تشغيل لـ WSL.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section>
        <SectionHead
          n="04.1"
          en="EXECUTION PLAN"
          ar="خطة التنفيذ خطوة بخطوة"
          lead={
            <>
              ثماني خطوات، كل واحدة تُنجز قبل التي تليها، ولا تُصرَّف الخطوة التالية قبل ظهور نتيجة
              التحقق في الحالية.
            </>
          }
        />

        <div className="mt-8 space-y-2">
          {PLAN.map((p, i) => (
            <Reveal key={p.s} delay={i * 45}>
              <div className="sheet grid gap-3 p-4 md:grid-cols-[auto_minmax(0,0.7fr)_minmax(0,1.5fr)_auto] md:items-center">
                <span className="font-mono text-[0.7rem] text-signal">{p.s}</span>
                <span className="text-[0.95rem]">{p.ar}</span>
                <code
                  className="scroll-x overflow-x-auto whitespace-nowrap bg-ink px-3 py-2 font-mono text-[0.72rem] text-[#e6e0d4]"
                  dir="ltr"
                >
                  {p.cmd}
                </code>
                <span className="text-[0.78rem] text-warm">{p.note}</span>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal>
          <div className="mt-6">
            <Callout tone="navy" title="لا شيء مما سبق نُفِّذ بعد">
              بيئة العمل الحالية لا تحتوي على Android SDK ولا محاكي، لذا سُجِّلت الخطوات كخطة لا
              كإنجاز. عند تنفيذها يُنقل كل صف إلى سجل الاختبارات أدناه بنتيجته الحقيقية.
            </Callout>
          </div>
        </Reveal>
      </section>

      <section>
        <SectionHead
          n="04.2"
          en="TEST LEDGER"
          ar="سجل الاختبارات"
          lead={
            <>
              الجدول أدناه هو مصدر الحقيقة الوحيد. ما نُفِّذ يُكتب بأنه نُفِّذ، وما لم يُنفَّذ يُكتب
              بأنه لم يُنفَّذ — بلا استثناء.
            </>
          }
        />

        <Reveal>
          <div className="sheet scroll-x mt-8 overflow-x-auto">
            <table className="w-full min-w-[46rem] border-collapse text-right">
              <thead>
                <tr className="border-b border-ink/20 bg-paper-2/70">
                  <th className="px-4 py-3 marker font-normal">SCOPE</th>
                  <th className="px-4 py-3 marker font-normal">COMMAND</th>
                  <th className="px-4 py-3 marker font-normal">RESULT</th>
                  <th className="px-4 py-3 marker font-normal">NOTE</th>
                </tr>
              </thead>
              <tbody>
                {tests.map((t, i) => (
                  <tr key={t.id} className={i % 2 ? "bg-ink/[0.02]" : ""}>
                    <td className="border-b border-ink/10 px-4 py-3 align-top text-[0.82rem] text-warm">
                      {t.scope}
                    </td>
                    <td className="border-b border-ink/10 px-4 py-3 align-top">
                      <code className="font-mono text-[0.75rem] text-navy" dir="ltr">
                        {t.command}
                      </code>
                    </td>
                    <td className="border-b border-ink/10 px-4 py-3 align-top whitespace-nowrap">
                      <ResultChip result={t.result} />
                    </td>
                    <td className="border-b border-ink/10 px-4 py-3 align-top text-[0.85rem] leading-7 text-ink-2">
                      {t.note}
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
          n="04.3"
          en="ROADMAP"
          ar="خارطة الطريق والمسار التالي"
          lead={
            <>
              ثمانية عشر مهمة في ست مراحل. المراحل 0–3 تخص التطبيق، و4–5 تخص النظام. المهام
              المعلَّمة <span className="text-signal">التالية</span> هي ما يُنفَّذ بعد هذه الجلسة.
            </>
          }
        />

        <Reveal>
          <div className="mt-4 flex flex-wrap gap-3">
            {next.map((n) => (
              <span key={n.id} className="border border-signal bg-signal/8 px-3 py-1.5 text-[0.85rem]">
                <span className="marker me-2 text-signal">NEXT</span>
                {n.title}
              </span>
            ))}
          </div>
        </Reveal>

        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {Object.entries(phases).map(([phase, group], gi) => (
            <Reveal key={phase} delay={gi * 70}>
              <div className="sheet h-full p-5">
                <div className="flex items-baseline justify-between">
                  <span className="marker text-signal">PHASE {String(phase).padStart(2, "0")}</span>
                  <span className="font-mono text-[0.7rem] text-warm">
                    {group.items.filter((i) => i.status === "done").length}/{group.items.length}
                  </span>
                </div>
                <h3 className="mt-2 text-[1.1rem]">{group.title}</h3>
                <ul className="mt-4 space-y-2.5">
                  {group.items.map((item) => (
                    <li key={item.id} className="flex gap-3 border-t border-ink/10 pt-2.5">
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 ${
                          item.status === "done"
                            ? "bg-navy"
                            : item.status === "next"
                              ? "bg-signal pulse-dot"
                              : "bg-warm/60"
                        }`}
                      />
                      <div>
                        <p
                          className={`text-[0.9rem] leading-6 ${
                            item.status === "done" ? "text-warm line-through decoration-warm/50" : ""
                          }`}
                        >
                          {item.title}
                        </p>
                        {item.note ? (
                          <p className="mt-0.5 text-[0.78rem] leading-6 text-warm">{item.note}</p>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal>
          <div className="mt-8">
            <Callout tone="navy" title="المسار التالي — باختصار">
              شاشة الإعداد الأولي وإنشاء كلمتَي المرور في التطبيق ← اختبار قرار التحقق على محاكي ←
              نشر التطبيق كتطبيق مميز مع قائمة السماح ← تفعيل مالك الجهاز واختبار إعادة الإقلاع ←
              عزل الشبكة عبر سياسة UID مع قناة طوارئ ← ثم فقط، عند ثبوت أن تغييرات خدمات النظام
              لا مفرّ منها، بدء بناء شجرة AOSP على وحدة معالجة مستقلة.
            </Callout>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
