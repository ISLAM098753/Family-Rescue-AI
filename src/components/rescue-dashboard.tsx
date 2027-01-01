"use client";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import type { RescueState } from "@/lib/rescue-server";
import type { RiskAssessment } from "@/lib/rescue";
import { bearingDegrees, directionArabic, distanceMeters } from "@/lib/rescue";

const RescueMap = dynamic(() => import("./rescue-map").then((m) => m.RescueMap), { ssr: false, loading: () => <div className="grid h-[26rem] place-items-center bg-paper-2 text-warm">تحميل الخريطة…</div> });
const statusAr: Record<string, string> = { stored: "محفوظة محلياً", queued: "في الطابور", sending: "قيد الإرسال", sent: "أُرسلت — بلا تأكيد", acknowledged: "استلام مؤكد", failed: "فشل — ستُعاد", expired: "توقفت المحاولات", active: "نشط", resolved: "مغلق" };
const sourceAr: Record<string, string> = { GPS: "GPS", NETWORK: "شبكة", BLE: "بلوتوث منخفض الطاقة", WIFI_RTT: "Wi-Fi RTT", UWB: "UWB", LAST_KNOWN: "آخر موقع معروف", MANUAL: "إدخال يدوي" };
const time = (value: unknown) => value ? new Date(String(value)).toLocaleString("ar", { hour12: false }) : "—";

export function RescueDashboard({ initial }: { initial: RescueState }) {
  const [state, setState] = useState(initial);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [picked, setPicked] = useState<{ lat: number; lon: number } | null>(null);
  const [accuracy, setAccuracy] = useState(25);
  const [source, setSource] = useState("MANUAL");
  const [contact, setContact] = useState({ name: "", phone: "", endpointUrl: "" });
  const [ack, setAck] = useState("");
  const [assessment, setAssessment] = useState<RiskAssessment | null>(null);
  const [signals, setSignals] = useState({ speedKph: 4.5, routeDeviationMeters: 0, connectionGapMinutes: 0, locationAccuracyMeters: 20, stationaryMinutes: 0, failedUnlocks: 0 });
  const [verification, setVerification] = useState<{ valid: boolean; count: number } | null>(null);
  const active = state.incidents.find((i) => i.status === "active");
  const last = state.locations.at(-1);
  const guidance = useMemo(() => {
    if (!last || !picked) return null;
    const distance = distanceMeters(last.latitude, last.longitude, picked.lat, picked.lon);
    const bearing = bearingDegrees(last.latitude, last.longitude, picked.lat, picked.lon);
    return { distance, bearing, direction: directionArabic(bearing) };
  }, [last, picked]);

  async function run(action: string, payload: Record<string, unknown> = {}) {
    setBusy(action); setNotice(null);
    try {
      const response = await fetch("/api/rescue", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, ...payload }) });
      const json = await response.json();
      if (!response.ok || !json.ok) throw new Error(json.error || "فشلت العملية");
      if (json.state) setState(json.state);
      if (json.assessment) setAssessment(json.assessment);
      if (json.verification) setVerification(json.verification);
      return json;
    } catch (error) {
      setNotice({ ok: false, text: error instanceof Error ? error.message : "تعذر تنفيذ العملية" }); throw error;
    } finally { setBusy(""); }
  }
  const safely = (action: string, payload: Record<string, unknown> = {}, success?: string) =>
    run(action, payload).then(() => success && setNotice({ ok: true, text: success })).catch(() => undefined);

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(async () => {
      const response = await fetch("/api/rescue", { cache: "no-store" }); const json = await response.json();
      if (json.state) setState(json.state);
    }, 15_000);
    return () => clearInterval(timer);
  }, [active]);

  function useDeviceLocation() {
    if (!navigator.geolocation) return setNotice({ ok: false, text: "هذا المتصفح لا يوفر الموقع" });
    setNotice({ ok: true, text: "جارٍ طلب موقع الجهاز…" });
    navigator.geolocation.getCurrentPosition((position) => {
      const coords = position.coords;
      setPicked({ lat: coords.latitude, lon: coords.longitude }); setAccuracy(Math.max(1, coords.accuracy));
      setSource(coords.accuracy <= 30 ? "GPS" : "NETWORK");
      safely("location", { latitude: coords.latitude, longitude: coords.longitude, accuracyMeters: Math.max(1, coords.accuracy), source: coords.accuracy <= 30 ? "GPS" : "NETWORK", capturedAt: new Date(position.timestamp).toISOString(), incidentId: active?.id }, "حُفظ موقع الجهاز مع دقته الفعلية");
    }, (error) => setNotice({ ok: false, text: `لم يُحفظ موقع: ${error.message}` }), { enableHighAccuracy: true, timeout: 12_000, maximumAge: 0 });
  }

  async function sealFile(file: File | undefined) {
    if (!file || !active) return setNotice({ ok: false, text: "أنشئ حادثاً واختر ملفاً أولاً" });
    if (file.size > 2 * 1024 * 1024) return setNotice({ ok: false, text: "الحد الأقصى للدليل 2MB" });
    const bytes = new Uint8Array(await file.arrayBuffer()); let binary = "";
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    await safely("evidence", { incidentId: active.id, fileName: file.name, mimeType: file.type || "application/octet-stream", dataBase64: btoa(binary) }, "شُفّر الدليل وأضيف إلى السلسلة");
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-8">
      <header className="flex flex-wrap items-end justify-between gap-5 border-b border-ink/20 pb-6">
        <div><p className="marker text-signal">LIVE RESCUE OPERATIONS</p><h1 className="mt-2 text-3xl md:text-5xl">مركز الإنقاذ</h1><p className="mt-2 max-w-2xl text-sm leading-7 text-ink-2">بيانات حقيقية محفوظة في PostgreSQL. لا تظهر «مستلمة» إلا بإثبات موقّع، ولا تتخذ مؤشرات المخاطر قرار استغاثة منفرداً.</p></div>
        <button disabled={busy === "sos"} onClick={() => safely("sos", {}, "أُنشئت الاستغاثة؛ راجع حالة كل مسار")} className="min-h-20 min-w-56 border-2 border-signal bg-signal px-8 text-xl text-white shadow-[6px_6px_0_#14110e] transition-transform active:translate-x-1 active:translate-y-1 active:shadow-none disabled:opacity-60">استغاثة فورية</button>
      </header>
      {notice && <div role="status" className={`mt-4 border px-4 py-3 text-sm ${notice.ok ? "border-navy/40 bg-navy/8 text-navy" : "border-signal/40 bg-signal/8 text-signal"}`}>{notice.text}</div>}

      <section className="mt-6 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="sheet overflow-hidden"><RescueMap locations={state.locations} onPick={(lat, lon) => { setPicked({ lat, lon }); setSource("MANUAL"); }} /><div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/15 px-4 py-3 text-xs text-warm"><span>انقر الخريطة لتحديد نقطة أو حساب الاتجاه إليها.</span><span>{state.locations.length} نقطة محفوظة</span></div></div>
        <div className="space-y-5">
          <div className="sheet p-5"><p className="marker">CURRENT INCIDENT</p>{active ? <><h2 className="mt-2 text-2xl text-signal">حادث نشط</h2><p className="mt-2 font-mono text-xs" dir="ltr">{active.id}</p><p className="mt-2 text-sm text-ink-2">بدأ: {time(active.createdAt)}</p><p className="mt-2 text-sm leading-7 text-ink-2">{active.lastLat == null ? "لا يوجد موقع موثوق مرتبط به." : `${active.lastLat.toFixed(6)}, ${active.lastLon?.toFixed(6)} — ±${active.accuracyMeters}م — ${sourceAr[active.locationSource ?? ""] ?? active.locationSource}`}</p><button onClick={() => safely("resolve", { incidentId: active.id }, "أُغلق الحادث وبقي السجل")} className="mt-4 w-full border border-ink px-4 py-2 text-sm hover:bg-ink hover:text-paper">إغلاق الحادث مع الاحتفاظ بالسجل</button></> : <><h2 className="mt-2 text-xl">لا حادث نشط</h2><p className="mt-2 text-sm leading-7 text-warm">يمكن تسجيل الموقع وجهات الاتصال قبل أي طارئ.</p></>}</div>
          <div className="sheet p-5"><p className="marker">LOCATION & GUIDANCE</p><button onClick={useDeviceLocation} className="mt-3 w-full bg-navy px-4 py-3 text-sm text-white">استخدام موقع هذا الجهاز</button><div className="mt-3 grid grid-cols-2 gap-2"><label className="text-xs text-warm">هامش الخطأ (م)<input type="number" min="1" value={accuracy} onChange={(e) => setAccuracy(Number(e.target.value))} className="mt-1 w-full border border-ink/25 bg-white/50 p-2 text-ink" /></label><div className="text-xs text-warm">المصدر<div className="mt-1 w-full border border-ink/15 bg-paper-2 p-2 text-ink">{sourceAr[source] ?? source}</div></div></div><p className="mt-3 break-all font-mono text-xs text-navy" dir="ltr">{picked ? `${picked.lat.toFixed(6)}, ${picked.lon.toFixed(6)}` : "no point selected"}</p><button disabled={!picked || busy === "location"} onClick={() => picked && safely("location", { latitude: picked.lat, longitude: picked.lon, accuracyMeters: accuracy, source, incidentId: active?.id }, "حُفظت النقطة ومصدرها وهامش خطأها")} className="mt-3 w-full border border-ink px-4 py-2 text-sm disabled:opacity-40">حفظ النقطة</button>{guidance && <p className="mt-3 border-t border-ink/15 pt-3 text-sm leading-7">المسافة إلى النقطة المحددة: <strong>{guidance.distance < 1000 ? `${guidance.distance.toFixed(0)} م` : `${(guidance.distance / 1000).toFixed(2)} كم`}</strong><br />الاتجاه التقريبي: {guidance.direction} ({guidance.bearing.toFixed(0)}°)</p>}</div>
        </div>
      </section>

      <section className="mt-8 grid gap-5 xl:grid-cols-[1fr_1.6fr]">
        <div className="sheet p-5"><p className="marker">TRUSTED CONTACTS</p><h2 className="mt-2 text-xl">جهات الإنقاذ الموثوقة</h2><div className="mt-4 space-y-2"><input aria-label="اسم جهة الاتصال" placeholder="الاسم" value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} className="w-full border border-ink/25 bg-white/50 p-2.5 text-sm" /><input aria-label="هاتف جهة الاتصال" placeholder="الهاتف (يستخدمه Android)" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} className="w-full border border-ink/25 bg-white/50 p-2.5 text-sm" dir="ltr" /><input aria-label="مسار استلام HTTPS" placeholder="https://…/api/rescue/receive" value={contact.endpointUrl} onChange={(e) => setContact({ ...contact, endpointUrl: e.target.value })} className="w-full border border-ink/25 bg-white/50 p-2.5 text-sm" dir="ltr" /><button onClick={() => safely("addContact", contact, "أُضيفت جهة الاتصال").then(() => setContact({ name: "", phone: "", endpointUrl: "" }))} className="w-full bg-ink px-4 py-2.5 text-sm text-paper">إضافة جهة موثوقة</button></div><ul className="mt-4 divide-y divide-ink/10">{state.contacts.map((c) => <li key={c.id} className="py-3 text-sm"><strong>{c.name}</strong><p className="mt-1 break-all text-xs text-warm" dir="ltr">{c.endpointUrl || c.phone}</p></li>)}{!state.contacts.length && <li className="py-4 text-sm text-warm">لا جهات بعد. ستبقى الاستغاثة محفوظة محلياً دون ادعاء إرسال.</li>}</ul></div>
        <div className="sheet overflow-hidden"><div className="flex items-center justify-between border-b border-ink/15 p-4"><div><p className="marker">DELIVERY OUTBOX</p><h2 className="mt-1 text-xl">حالات الإرسال والاستلام</h2></div><button onClick={() => safely("dispatch", {}, "فُحصت المسارات المستحقة")} className="border border-ink/30 px-3 py-2 text-xs">إعادة المحاولة المستحقة</button></div><div className="scroll-x max-h-[28rem] overflow-auto"><table className="w-full min-w-[42rem] text-right text-xs"><thead className="bg-paper-2 text-warm"><tr><th className="p-3">المسار</th><th className="p-3">الجهة</th><th className="p-3">الحالة</th><th className="p-3">المحاولات</th><th className="p-3">التفصيل</th></tr></thead><tbody>{state.messages.map((m) => <tr key={m.id} className="border-t border-ink/10"><td className="p-3 font-mono" dir="ltr">{m.transport.split(":")[0]}</td><td className="p-3">{state.contacts.find((c) => c.id === m.contactId)?.name ?? "نسخة الجهاز"}</td><td className={`p-3 ${m.status === "acknowledged" ? "text-navy" : m.status === "failed" || m.status === "expired" ? "text-signal" : ""}`}>{statusAr[m.status] ?? m.status}</td><td className="p-3">{m.attempts}</td><td className="max-w-64 p-3 leading-6 text-warm">{m.lastError || (m.acknowledgedAt ? time(m.acknowledgedAt) : "—")}</td></tr>)}</tbody></table>{!state.messages.length && <p className="p-6 text-center text-sm text-warm">لا رسائل بعد.</p>}</div><details className="border-t border-ink/15 p-4"><summary className="cursor-pointer text-sm text-navy">إدخال إثبات استلام موقّع</summary><textarea value={ack} onChange={(e) => setAck(e.target.value)} placeholder="ack;id=…;nonce=…;receiver=…;signature=…" className="mt-3 h-24 w-full border border-ink/25 bg-white/50 p-2 font-mono text-xs" dir="ltr" /><button onClick={() => safely("ack", { ack }, "قُبل إثبات الاستلام وتغيرت الحالة")} className="mt-2 border border-ink px-4 py-2 text-xs">تحقق وسجّل الاستلام</button></details></div>
      </section>

      <section className="mt-8 grid gap-5 lg:grid-cols-2">
        <div className="sheet p-5"><p className="marker">INTERPRETABLE RISK MODEL</p><h2 className="mt-2 text-xl">مؤشرات المخاطر — لا إرسال تلقائي</h2><div className="mt-4 grid grid-cols-2 gap-3">{([["speedKph", "السرعة كم/س"], ["routeDeviationMeters", "الانحراف م"], ["connectionGapMinutes", "انقطاع الاتصال د"], ["locationAccuracyMeters", "هامش الموقع م"], ["stationaryMinutes", "الثبات د"], ["failedUnlocks", "محاولات الفتح"]] as const).map(([key, label]) => <label key={key} className="text-xs text-warm">{label}<input type="number" min="0" value={signals[key]} onChange={(e) => setSignals({ ...signals, [key]: Number(e.target.value) })} className="mt-1 w-full border border-ink/25 bg-white/50 p-2 text-ink" /></label>)}</div><button onClick={() => safely("assess", { ...signals, incidentId: active?.id })} className="mt-4 bg-ink px-5 py-2.5 text-sm text-paper">تحليل المؤشرات</button>{assessment && <div className="mt-4 border-t border-ink/15 pt-4"><div className="flex items-end justify-between"><strong className={`text-2xl ${assessment.level === "LOW" ? "text-navy" : "text-signal"}`}>{assessment.level}</strong><span className="font-mono text-sm">{assessment.score}/100 · ثقة {Math.round(assessment.confidence * 100)}%</span></div><div className="mt-2 h-1.5 bg-ink/10"><div className="h-full bg-signal" style={{ width: `${assessment.score}%` }} /></div><ul className="mt-3 space-y-1 text-sm leading-7 text-ink-2">{assessment.reasons.map((r) => <li key={r}>— {r}</li>)}</ul><p className="mt-3 text-xs leading-6 text-warm">الإجراء المقترح: {assessment.recommendedActions.join("؛ ")}. هذا تقييم احتمالي قابل للتفسير ولا يُرسل استغاثة وحده.</p></div>}</div>
        <div className="sheet p-5"><p className="marker">ENCRYPTED EVIDENCE</p><h2 className="mt-2 text-xl">الأدلة المشفرة وسلسلة السلامة</h2><p className="mt-2 text-sm leading-7 text-warm">AES-256-GCM + SHA-256 لكل ملف، وربط كل سجل بسابقه. فك التشفير أثناء التحقق يتم في الذاكرة ولا يُنشئ نسخة عامة.</p><input type="file" onChange={(e) => sealFile(e.target.files?.[0]).catch(() => undefined)} className="mt-4 w-full border border-ink/25 p-3 text-sm" /><button onClick={() => safely("verifyEvidence")} className="mt-3 border border-ink px-4 py-2 text-sm">فحص السلسلة بفك التشفير والتحقق</button>{verification && <p className={`mt-3 text-sm ${verification.valid ? "text-navy" : "text-signal"}`}>{verification.valid ? "السلسلة سليمة" : "السلسلة مكسورة"} — {verification.count} سجل</p>}<ul className="mt-4 max-h-56 divide-y divide-ink/10 overflow-auto">{state.evidence.map((e) => <li key={e.id} className="py-2 text-xs"><strong>{e.fileName}</strong><span className="ms-2 text-warm">{e.byteLength} bytes</span><p className="mt-1 break-all font-mono text-[0.65rem] text-warm" dir="ltr">{e.chainHash}</p></li>)}{!state.evidence.length && <li className="py-4 text-sm text-warm">لا أدلة محفوظة.</li>}</ul></div>
      </section>

      <details className="sheet mt-8 p-5"><summary className="cursor-pointer marker">AUDIT TRAIL / {state.audit.length}</summary><ul className="mt-4 divide-y divide-ink/10">{state.audit.map((a) => <li key={a.id} className="grid gap-2 py-2 text-xs md:grid-cols-[10rem_12rem_1fr]"><span className="text-warm">{time(a.createdAt)}</span><span className="font-mono text-navy" dir="ltr">{a.action}</span><span className="leading-6 text-ink-2">{a.detail}</span></li>)}</ul></details>
      <p className="mt-6 text-xs leading-6 text-warm">الموقع اليدوي منخفض الثقة بطبيعته. Wi-Fi RTT وUWB وBLE تظهر كمصادر فقط عندما يرسلها جهاز يدعمها؛ لا تولّد الواجهة قراءات لهذه التقنيات.</p>
    </div>
  );
}
