export type RiskSignals = {
  speedKph: number;
  routeDeviationMeters: number;
  connectionGapMinutes: number;
  locationAccuracyMeters: number;
  stationaryMinutes: number;
  failedUnlocks: number;
  manualSos?: boolean;
  duressUnlock?: boolean;
};
export type RiskAssessment = {
  score: number;
  level: "LOW" | "WATCH" | "HIGH" | "CRITICAL";
  confidence: number;
  reasons: string[];
  recommendedActions: string[];
  requiresHumanConfirmation: boolean;
};

export function assessRisk(s: RiskSignals, baselineSamples = 40): RiskAssessment {
  if (s.manualSos || s.duressUnlock) return {
    score: 100, level: "CRITICAL", confidence: 1,
    reasons: [s.duressUnlock ? "استخدام صريح لمفتاح الاستغاثة" : "طلب استغاثة يدوي صريح"],
    recommendedActions: ["إنشاء حادث فوراً", "إرسال آخر موقع عبر المسارات المتاحة", "انتظار إثبات الاستلام"],
    requiresHumanConfirmation: false,
  };
  const reasons: string[] = [];
  let raw = 0;
  const speedSigma = Math.abs(s.speedKph - 4.5) / 3;
  if (speedSigma > 2.2 && baselineSamples >= 12) { raw += Math.min(3, speedSigma - 2.2) * 8; reasons.push("تغير سرعة غير معتاد عن خط الأساس"); }
  if (s.routeDeviationMeters > 250) { raw += Math.min(4, (s.routeDeviationMeters - 250) / 500) * 7; reasons.push("انحراف عن المسار المصرح بمراقبته"); }
  if (s.connectionGapMinutes > 8) { raw += Math.min(4, (s.connectionGapMinutes - 8) / 10) * 6; reasons.push("انقطاع اتصال أطول من المتوقع"); }
  if (s.stationaryMinutes > 45 && s.speedKph < 1) { raw += 8; reasons.push("ثبات طويل أثناء المتابعة"); }
  if (s.failedUnlocks >= 3) { raw += Math.min(5, s.failedUnlocks - 2) * 4; reasons.push("محاولات فتح متكررة غير ناجحة"); }
  const poor = !Number.isFinite(s.locationAccuracyMeters) || s.locationAccuracyMeters > 100;
  if (poor) raw *= 0.45;
  const score = Math.max(0, Math.min(95, Math.round(100 / (1 + Math.exp(-(raw - 35) / 18)) - 8)));
  const confidence = Math.max(0.05, Math.min(0.92,
    (0.25 + reasons.length * 0.12 + Math.min(60, baselineSamples) / 240) * (poor ? 0.55 : 1)));
  const level = score >= 70 && confidence >= 0.65 && reasons.length >= 2 ? "CRITICAL"
    : score >= 45 && reasons.length >= 2 ? "HIGH" : score >= 25 ? "WATCH" : "LOW";
  return {
    score, level, confidence, reasons, requiresHumanConfirmation: true,
    recommendedActions: level === "LOW" ? ["مواصلة المراقبة المحلية فقط"]
      : level === "WATCH" ? ["حفظ آخر موقع موثوق", "طلب تحديث قبل الاستنتاج"]
      : ["عرض التنبيه للمستخدم للتأكيد", "تجهيز الاستغاثة دون إرسال تلقائي"],
  };
}

const EARTH = 6_371_000;
export function distanceMeters(aLat: number, aLon: number, bLat: number, bLon: number) {
  const dLat = (bLat - aLat) * Math.PI / 180, dLon = (bLon - aLon) * Math.PI / 180;
  const p1 = aLat * Math.PI / 180, p2 = bLat * Math.PI / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH * Math.asin(Math.sqrt(Math.max(0, Math.min(1, h))));
}
export function bearingDegrees(aLat: number, aLon: number, bLat: number, bLon: number) {
  const p1 = aLat * Math.PI / 180, p2 = bLat * Math.PI / 180, dl = (bLon - aLon) * Math.PI / 180;
  const y = Math.sin(dl) * Math.cos(p2);
  const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}
export function directionArabic(bearing: number) {
  return ["شمال", "شمال شرق", "شرق", "جنوب شرق", "جنوب", "جنوب غرب", "غرب", "شمال غرب"][Math.floor(((bearing % 360) + 22.5) / 45) % 8];
}

export function canonicalSos(input: {
  id: string; incidentId: string; createdAtMs: number; nonce: string;
  latitude: number | null; longitude: number | null; accuracyMeters: number | null;
}) {
  const f = (v: number | null, digits: number) => v == null ? "unknown" : v.toFixed(digits);
  return [`v=1`, `id=${input.id}`, `incident=${input.incidentId}`, `time=${input.createdAtMs}`, `nonce=${input.nonce}`,
    `lat=${f(input.latitude, 6)}`, `lon=${f(input.longitude, 6)}`, `accuracy=${f(input.accuracyMeters, 1)}`].join(";");
}

export function nextRetry(attempts: number, now = Date.now()) {
  const delays = [0, 15_000, 60_000, 300_000, 900_000, 3_600_000];
  if (attempts >= 12) return { expired: true, at: now };
  const delay = delays[Math.min(attempts, delays.length - 1)] * (1 << Math.min(2, Math.floor(attempts / delays.length)));
  return { expired: false, at: now + delay };
}
