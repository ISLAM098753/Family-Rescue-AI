"use client";

import { useEffect, useRef, useState } from "react";

type Mode = "idle" | "normal" | "duress" | "wrong";
type Enforce = "apk" | "priv" | "aosp";

const TRUE_KEY = "7391-TRUE";
const DURESS_KEY = "4213-RESCUE";

const LAYER_LABEL: Record<string, string> = {
  apk: "APK عادي",
  priv: "priv-app",
  aosp: "AOSP",
};

type Row = {
  id: string;
  label: string;
  layer: Enforce;
  normal: string;
  duress: string;
  apkOnly?: string;
};

const ROWS: Row[] = [
  {
    id: "uid",
    label: "سياسة UID لتطبيقات العادية",
    layer: "priv",
    normal: "لا سياسة — مرور حر",
    duress: "REJECT عبر سلسلة fw/netd",
    apkOnly: "معزولة داخل نفق VPN محلي",
  },
  {
    id: "channel",
    label: "قناة الطوارئ — UID 10234",
    layer: "priv",
    normal: "خاملة، بانتظار الحدث",
    duress: "ALLOW — تُرسل الباقات",
    apkOnly: "تعمل لكنها داخل نفس النفق",
  },
  {
    id: "vpn",
    label: "أيقونة وتنبيه VPN في شريط الحالة",
    layer: "apk",
    normal: "لا شيء",
    duress: "تظهر — تكشف الوضع",
  },
  {
    id: "notif",
    label: "إخفاء إشعارات التطبيقات",
    layer: "aosp",
    normal: "معطّل",
    duress: "مفعّل في NotificationManagerService",
  },
  {
    id: "flag",
    label: "persist.sys.familyrescue.duress_active",
    layer: "aosp",
    normal: "0",
    duress: "1",
  },
  {
    id: "loc",
    label: "خدمة الموقع الأمامية",
    layer: "apk",
    normal: "تعمل",
    duress: "تعمل دون انقطاع",
  },
  {
    id: "admin",
    label: "منع التعطيل وإلغاء التثبيت",
    layer: "priv",
    normal: "Device Owner",
    duress: "Device Owner",
  },
];

function statusFor(row: Row, mode: Mode, enforce: Enforce): string {
  if (mode !== "duress") return row.normal;
  if (row.layer === "priv" && enforce === "apk") {
    return row.apkOnly ?? "غير متاح — تطبيق عادي بلا صلاحية";
  }
  if (row.layer === "aosp" && enforce !== "aosp") {
    return "غير متاح — يحتاج تعديل نظام";
  }
  return row.duress;
}

function layerAvailable(row: Row, enforce: Enforce): boolean {
  if (row.layer === "apk") return true;
  if (row.layer === "priv") return enforce === "priv" || enforce === "aosp";
  return enforce === "aosp";
}

type Event = { id: number; keyType: string; facade: string; createdAt: string };

export function Simulator({ initialEvents }: { initialEvents: Event[] }) {
  const [mode, setMode] = useState<Mode>("idle");
  const [enforce, setEnforce] = useState<Enforce>("priv");
  const [attempts, setAttempts] = useState(0);
  const [input, setInput] = useState("");
  const [packets, setPackets] = useState(0);
  const [events, setEvents] = useState<Event[]>(initialEvents);
  const [busy, setBusy] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);

  const facadeRevealed = mode === "duress" && enforce === "apk";

  useEffect(() => {
    if (mode !== "duress") return;
    const id = setInterval(() => setPackets((p) => p + 3), 900);
    return () => clearInterval(id);
  }, [mode]);

  useEffect(() => {
    if (mode === "duress" && logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [mode, packets]);

  async function record(keyType: string, facade: string, state: Record<string, string>) {
    setBusy(true);
    try {
      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyType, facade, systemState: state }),
      });
      const json = await res.json();
      if (json?.event) {
        setEvents((prev) => [...prev, json.event].slice(-12));
      }
    } catch {
      /* السجل محلي فقط عند تعذّر الشبكة */
    } finally {
      setBusy(false);
    }
  }

  function attempt(value: string, keyType: "real" | "duress" | "wrong") {
    if (attempts >= 5) return;
    const trimmed = value.trim();
    if (trimmed === TRUE_KEY) {
      setMode("normal");
      setAttempts(0);
      setPackets(0);
      setInput("");
      void record("real", "الجهاز يعمل بصورة طبيعية", { enforce, flag: "0" });
      return;
    }
    if (trimmed === DURESS_KEY) {
      setMode("duress");
      setAttempts(0);
      setInput("");
      void record("duress", "إيقاف الإنترنت تم بنجاح", { enforce, flag: "1" });
      return;
    }
    setMode("wrong");
    setAttempts((a) => a + 1);
    setInput("");
    void record("wrong", "كلمة مرور غير صحيحة", { enforce, flag: "0" });
  }

  const locked = attempts >= 5;

  return (
    <div className="space-y-5">
      {/* شريط التحذير: هذه نمذجة لا اختبار */}
      <div className="flex flex-wrap items-center gap-3 border border-signal/40 bg-signal/8 px-4 py-3">
        <span className="marker text-signal">SIMULATION ONLY</span>
        <p className="flex-1 text-[0.85rem] leading-6 text-ink-2">
          نمذجة توضيحية للآلية داخل هذه الصفحة. <strong>لم يُنفَّذ أي شيء منها على جهاز أو محاكي</strong>{" "}
          — حالة كل صف مكتوبة كما ستكون على نظام مدمج، لا كما هي اليوم.
        </p>
      </div>

      {/* اختيار آلية العزل */}
      <div className="sheet flex flex-wrap items-center gap-3 p-4">
        <span className="marker">ISOLATION MECHANISM</span>
        <div className="flex flex-wrap gap-2" role="group" aria-label="آلية العزل">
          {(
            [
              ["apk", "تطبيق عادي عبر VPN"],
              ["priv", "priv-app + MANAGE_NETWORK_POLICY"],
              ["aosp", "تعديل AOSP"],
            ] as [Enforce, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setEnforce(key)}
              aria-pressed={enforce === key}
              className={`border px-3 py-1.5 font-mono text-[0.7rem] transition-colors ${
                enforce === key
                  ? "border-ink bg-ink text-paper"
                  : "border-ink/25 text-ink-2 hover:bg-ink/8"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="w-full text-[0.8rem] leading-6 text-warm md:w-auto md:flex-1">
          {enforce === "apk"
            ? "الأخف تنفيذاً والأكثر كشفاً: أيقونة VPN وتنبيه دائم يراه المعتدي."
            : enforce === "priv"
              ? "المسار المعتمد: عزل على مستوى UID بلا أي أثر مرئي — يحتاج التطبيق في قسم النظام."
              : "الأكثر تحكماً: يشمل إخفاء الإشعارات وعلامات الواجهة — يحتاج شجرة AOSP."}
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        {/* ============ الواجهة الظاهرية ============ */}
        <section className="sheet overflow-hidden">
          <div className="flex items-center justify-between border-b border-ink/15 bg-paper-2/70 px-4 py-2.5">
            <span className="marker">01 / WHAT THE ATTACKER SEES</span>
            <span className="font-mono text-[0.65rem] text-warm" dir="ltr">
              {mode.toUpperCase()}
            </span>
          </div>

          <div className="p-5">
            <div
              className={`mx-auto w-full max-w-[19rem] rounded-[1.4rem] border-[6px] border-ink bg-[#0d0b09] p-3 shadow-[0_18px_40px_-24px_rgba(20,17,14,0.8)]`}
            >
              {/* شريط الحالة */}
              <div className="flex items-center justify-between px-1 pb-2 font-mono text-[0.55rem] text-[#cfc7b8]">
                <span dir="ltr">09:41</span>
                <span className="flex items-center gap-1.5">
                  {facadeRevealed ? (
                    <span
                      className="flex items-center gap-1 border border-signal px-1 py-px text-signal"
                      title="أيقونة VPN تكشف وضع الاستغاثة"
                      dir="ltr"
                    >
                      ⌁ VPN
                    </span>
                  ) : null}
                  {mode === "duress" ? (
                    <span className="text-[#7fa7d8]" dir="ltr">
                      ▮▮▮
                    </span>
                  ) : (
                    <span className="text-[#7fa7d8]" dir="ltr">
                      ▮▮▮
                    </span>
                  )}
                  <span dir="ltr">84%</span>
                </span>
              </div>

              {/* المحتوى */}
              <div className="min-h-[16rem] rounded-[1rem] bg-[#16130f] p-3 text-[#eae4d8]">
                {mode === "idle" ? (
                  <div className="flex h-[15rem] flex-col items-center justify-center gap-2 text-center">
                    <span className="marker text-[#a49b8c]">LOCKED</span>
                    <p className="text-sm text-[#a49b8c]">أدخل كلمة المرور للمتابعة</p>
                    <p className="font-mono text-[0.6rem] text-[#9a9184]" dir="ltr">
                      PBKDF2 · 100000 · SHA-256
                    </p>
                  </div>
                ) : mode === "wrong" ? (
                  <div className="flex h-[15rem] flex-col items-center justify-center gap-3 text-center">
                    <span className="text-2xl">⌀</span>
                    <p className="text-sm">كلمة مرور غير صحيحة</p>
                    <p className="font-mono text-[0.65rem] text-[#c98b8b]" dir="ltr">
                      ATTEMPT {attempts} / 5
                    </p>
                    {locked ? (
                      <p className="border border-signal px-2 py-1 text-[0.7rem] text-signal">
                        تم إيقاف المحاولات مؤقتاً
                      </p>
                    ) : null}
                  </div>
                ) : (
                  <div className="flex h-[15rem] flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">
                        {mode === "duress" ? "الإعدادات" : "الجهاز"}
                      </span>
                      <span className="marker text-[#a49b8c]">
                        {mode === "duress" ? "NETWORK" : "HOME"}
                      </span>
                    </div>

                    <div className="space-y-2 text-[0.72rem]">
                      {mode === "duress" ? (
                        <>
                          <div className="flex items-center justify-between border border-[#2a251e] bg-[#1d1a15] px-2.5 py-2">
                            <span>الإنترنت</span>
                            <span className="flex items-center gap-2 text-[#a49b8c]">
                              مغلق
                              <span className="inline-block h-3.5 w-7 rounded-full bg-[#3a342c] p-0.5">
                                <span className="block h-2.5 w-2.5 rounded-full bg-[#6b6357]" />
                              </span>
                            </span>
                          </div>
                          <div className="flex items-center justify-between border border-[#2a251e] bg-[#1d1a15] px-2.5 py-2">
                            <span>بيانات الجوال</span>
                            <span className="flex items-center gap-2 text-[#a49b8c]">
                              مغلق
                              <span className="inline-block h-3.5 w-7 rounded-full bg-[#3a342c] p-0.5">
                                <span className="block h-2.5 w-2.5 rounded-full bg-[#6b6357]" />
                              </span>
                            </span>
                          </div>
                          <div className="flex items-center justify-between border border-[#2a251e] bg-[#1d1a15] px-2.5 py-2">
                            <span>الإشعارات</span>
                            <span className="text-[#a49b8c]">0 جديدة</span>
                          </div>
                          <div className="mt-3 border border-signal/50 bg-signal/12 px-2.5 py-2 text-[0.72rem] text-[#f0c8c8]">
                            ✓ تم إيقاف الإنترنت بنجاح
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="flex items-center justify-between border border-[#2a251e] bg-[#1d1a15] px-2.5 py-2">
                            <span>الإنترنت</span>
                            <span className="flex items-center gap-2 text-[#9fc3a4]">
                              يعمل
                              <span className="inline-block h-3.5 w-7 rounded-full bg-navy p-0.5">
                                <span className="block h-2.5 w-2.5 translate-x-[-0.15rem] rounded-full bg-white" />
                              </span>
                            </span>
                          </div>
                          <div className="flex items-center justify-between border border-[#2a251e] bg-[#1d1a15] px-2.5 py-2">
                            <span>الإشعارات</span>
                            <span className="text-[#a49b8c]">3 جديدة</span>
                          </div>
                          <div className="flex items-center justify-between border border-[#2a251e] bg-[#1d1a15] px-2.5 py-2">
                            <span>وضع الطوارئ</span>
                            <span className="text-[#a49b8c]">معطّل</span>
                          </div>
                        </>
                      )}
                    </div>

                    <p className="mt-auto text-center font-mono text-[0.55rem] text-[#a49b8c]">
                      {mode === "duress" ? "FACADE VIEW" : "NORMAL VIEW"}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* إدخال المفتاح */}
            <div className="mt-5 space-y-3">
              <div className="flex gap-2">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && attempt(input, "wrong")}
                  disabled={locked}
                  dir="ltr"
                  placeholder="type a password…"
                  aria-label="كلمة المرور"
                  className="min-w-0 flex-1 border border-ink/25 bg-white/60 px-3 py-2 font-mono text-[0.8rem] outline-none placeholder:text-warm/70 focus:border-ink disabled:opacity-50"
                />
                <button
                  onClick={() => attempt(input, "wrong")}
                  disabled={locked || busy}
                  className="border border-ink bg-ink px-4 py-2 font-mono text-[0.7rem] tracking-widest text-paper transition-opacity hover:opacity-85 disabled:opacity-40"
                >
                  ENTER
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => attempt(TRUE_KEY, "real")}
                  disabled={locked}
                  className="border border-navy/50 bg-navy/8 px-3 py-2.5 text-right transition-colors hover:bg-navy/16 disabled:opacity-40"
                >
                  <span className="marker block text-navy">TRUE KEY</span>
                  <span className="mt-1 block text-[0.85rem]">مفتاح الحقيقة</span>
                  <span className="mt-0.5 block font-mono text-[0.6rem] text-warm" dir="ltr">
                    {TRUE_KEY}
                  </span>
                </button>
                <button
                  onClick={() => attempt(DURESS_KEY, "duress")}
                  disabled={locked}
                  className="border border-signal/50 bg-signal/8 px-3 py-2.5 text-right transition-colors hover:bg-signal/16 disabled:opacity-40"
                >
                  <span className="marker block text-signal">DURESS KEY</span>
                  <span className="mt-1 block text-[0.85rem]">مفتاح الاستغاثة</span>
                  <span className="mt-0.5 block font-mono text-[0.6rem] text-warm" dir="ltr">
                    {DURESS_KEY}
                  </span>
                </button>
              </div>
              <p className="text-[0.75rem] leading-6 text-warm">
                أي نص آخر يُحاكى ككلمة خاطئة مع عدّاد محاولات. المفاتيح أعلاه تجريبية مكشوفة للعرض.
              </p>
            </div>
          </div>
        </section>

        {/* ============ الحقيقة النظامية ============ */}
        <section className="sheet overflow-hidden">
          <div className="flex items-center justify-between border-b border-ink/15 bg-ink px-4 py-2.5 text-paper">
            <span className="marker text-paper/70">02 / ACTUAL SYSTEM STATE</span>
            <span
              className={`flex items-center gap-1.5 font-mono text-[0.65rem] ${
                mode === "duress" ? "text-signal-l" : "text-paper/60"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 ${mode === "duress" ? "bg-signal pulse-dot" : "bg-paper/40"}`}
              />
              {mode === "duress" ? "DURESS ACTIVE" : "STANDBY"}
            </span>
          </div>

          <div className="divide-y divide-ink/10">
            {ROWS.map((row) => {
              const available = layerAvailable(row, enforce);
              const value = statusFor(row, mode, enforce);
              const flagged =
                mode === "duress" &&
                ((row.id === "vpn" && enforce === "apk") ||
                  (!available && enforce !== "aosp"));
              return (
                <div key={row.id} className="flex flex-wrap items-start gap-x-4 gap-y-1.5 px-4 py-3">
                  <div className="min-w-[11rem] flex-1">
                    <p className="text-[0.88rem] leading-6">{row.label}</p>
                    <span className="marker mt-0.5 inline-block text-[0.58rem]">
                      {LAYER_LABEL[row.layer]}
                    </span>
                  </div>
                  <p
                    className={`max-w-full flex-[1.2] break-words font-mono text-[0.74rem] leading-6 ${
                      flagged ? "text-signal" : mode === "duress" ? "text-ink" : "text-warm"
                    }`}
                    dir={row.id === "flag" ? "ltr" : undefined}
                  >
                    {value}
                    {row.id === "channel" && mode === "duress" && available ? (
                      <span className="ms-2 text-navy tabular-nums" dir="ltr">
                        [{packets} pkt]
                      </span>
                    ) : null}
                    {!available && mode === "duress" ? (
                      <span className="ms-2 text-signal">⚠</span>
                    ) : null}
                  </p>
                </div>
              );
            })}
          </div>

          <div
            className={`border-t px-4 py-3 text-[0.82rem] leading-7 ${
              facadeRevealed
                ? "border-signal/40 bg-signal/8 text-signal"
                : "border-ink/15 bg-paper-2/60 text-ink-2"
            }`}
          >
            {facadeRevealed ? (
              <>
                <strong>الواجهة مكسورة:</strong> أيقونة VPN وتنبيهه ظاهران في شريط الحالة — المعتدي
                يرى أن شيئاً ما يمرّ بالشبكة. هذا سبب رفض مسار VPN لوضع الاستغاثة.
              </>
            ) : mode === "duress" && enforce === "priv" ? (
              <>
                <strong>عزل بلا أثر مرئي:</strong> سياسة UID على مستوى netd، لا نفق، لا أيقونة، لا
                إشعار. القناة الطوارئ مستثناة بسياسة ALLOW.
              </>
            ) : mode === "duress" && enforce === "aosp" ? (
              <>
                <strong>الكامل:</strong> العزل مدعوم بإخفاء الإشعارات وعلامات الواجهة من داخل خدمات
                النظام نفسها.
              </>
            ) : mode === "normal" ? (
              <>
                <strong>وضع حقيقي:</strong> لا سياسات، لا عزل، لا علامة. النظام يسلّك نفسه تماماً.
              </>
            ) : (
              <>الجهاز في وضع الانتظار. اختر مفتاحاً لتشغيل المحاكاة.</>
            )}
          </div>
        </section>
      </div>

      {/* سجل الأحداث */}
      <div className="sheet">
        <div className="flex items-center justify-between border-b border-ink/15 px-4 py-2.5">
          <span className="marker">EVENT LOG — POSTGRESQL</span>
          <span className="font-mono text-[0.65rem] text-warm">{events.length} rows</span>
        </div>
        <div ref={logRef} className="scroll-x max-h-44 overflow-y-auto px-4 py-3">
          {events.length === 0 ? (
            <p className="py-4 text-center text-[0.85rem] text-warm">
              لا أحداث بعد — شغّل المحاكاة ليُسجَّل الحدث في قاعدة البيانات.
            </p>
          ) : (
            <ul className="space-y-1.5 font-mono text-[0.7rem]" dir="ltr">
              {events.map((ev) => (
                <li key={ev.id} className="flex items-center gap-3">
                  <span className="text-warm">
                    {new Date(ev.createdAt).toLocaleTimeString("en-GB")}
                  </span>
                  <span
                    className={
                      ev.keyType === "duress"
                        ? "text-signal"
                        : ev.keyType === "real"
                          ? "text-navy"
                          : "text-warm"
                    }
                  >
                    {ev.keyType.toUpperCase().padEnd(7, " ")}
                  </span>
                  <span className="text-ink-2">{ev.facade}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
