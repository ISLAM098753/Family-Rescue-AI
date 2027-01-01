package com.familyrescue.ai

import kotlin.math.exp
import kotlin.math.pow

/** خط أساس شخصي يتعلم تدريجياً دون إرسال بيانات خارج الجهاز. */
data class PersonalBaseline(
    val meanSpeedKph: Double = 4.5,
    val speedVariance: Double = 9.0,
    val samples: Int = 0,
) {
    fun update(speedKph: Double): PersonalBaseline {
        if (!speedKph.isFinite() || speedKph < 0 || speedKph > 250) return this
        val alpha = if (samples < 20) 0.15 else 0.04
        val delta = speedKph - meanSpeedKph
        return PersonalBaseline(
            meanSpeedKph = meanSpeedKph + alpha * delta,
            speedVariance = (1 - alpha) * (speedVariance + alpha * delta.pow(2)),
            samples = samples + 1,
        )
    }
}

data class RiskSignals(
    val speedKph: Double,
    val routeDeviationMeters: Double = 0.0,
    val connectionGapMinutes: Double = 0.0,
    val locationAccuracyMeters: Double = 20.0,
    val stationaryMinutes: Double = 0.0,
    val failedUnlocks: Int = 0,
    val manualSos: Boolean = false,
    val duressUnlock: Boolean = false,
)

enum class RiskLevel { LOW, WATCH, HIGH, CRITICAL }

data class RiskAssessment(
    val score: Int,
    val level: RiskLevel,
    val confidence: Double,
    val reasons: List<String>,
    val recommendedActions: List<String>,
    /** المؤشرات الاحتمالية لا ترسل استغاثة تلقائياً أبداً. */
    val requiresHumanConfirmation: Boolean,
)

/** نموذج مؤشرات قابل للتفسير، وليس ادعاء شبكة عصبية مدرّبة. */
object RiskAssessmentEngine {
    fun assess(signals: RiskSignals, baseline: PersonalBaseline): RiskAssessment {
        if (signals.manualSos || signals.duressUnlock) return RiskAssessment(
            100, RiskLevel.CRITICAL, 1.0,
            listOf(if (signals.duressUnlock) "استخدام صريح لمفتاح الاستغاثة" else "طلب استغاثة يدوي صريح"),
            listOf("إنشاء حادث فوراً", "إرسال آخر موقع عبر كل المسارات المتاحة", "انتظار تأكيد الاستلام"),
            requiresHumanConfirmation = false,
        )

        val reasons = mutableListOf<String>()
        var score = 0.0
        val speedSigma = (signals.speedKph - baseline.meanSpeedKph) /
            baseline.speedVariance.coerceAtLeast(1.0).let { kotlin.math.sqrt(it) }
        if (speedSigma > 2.2 && baseline.samples >= 12) {
            score += (speedSigma - 2.2).coerceAtMost(3.0) * 8
            reasons += "تغير سرعة غير معتاد مقارنة بخط الأساس الشخصي"
        }
        if (signals.routeDeviationMeters > 250) {
            score += ((signals.routeDeviationMeters - 250) / 500).coerceAtMost(4.0) * 7
            reasons += "انحراف عن المسار المصرح بمراقبته"
        }
        if (signals.connectionGapMinutes > 8) {
            score += ((signals.connectionGapMinutes - 8) / 10).coerceAtMost(4.0) * 6
            reasons += "انقطاع اتصال أطول من المتوقع"
        }
        if (signals.stationaryMinutes > 45 && signals.speedKph < 1) {
            score += 8
            reasons += "ثبات طويل مع بقاء حالة المتابعة نشطة"
        }
        if (signals.failedUnlocks >= 3) {
            score += (signals.failedUnlocks - 2).coerceAtMost(5) * 4
            reasons += "محاولات فتح متكررة غير ناجحة"
        }

        val poorAccuracy = signals.locationAccuracyMeters > 100 || !signals.locationAccuracyMeters.isFinite()
        if (poorAccuracy) score *= 0.45
        val bounded = (100.0 / (1.0 + exp(-(score - 35.0) / 18.0)) - 8.0).coerceIn(0.0, 95.0)
        val evidenceCount = reasons.size
        val confidence = (0.25 + evidenceCount * 0.12 + baseline.samples.coerceAtMost(60) / 240.0)
            .times(if (poorAccuracy) 0.55 else 1.0).coerceIn(0.05, 0.92)
        // إشارة واحدة ضعيفة لا تكفي لرفع مستوى الخطر.
        val level = when {
            bounded >= 70 && confidence >= 0.65 && evidenceCount >= 2 -> RiskLevel.CRITICAL
            bounded >= 45 && evidenceCount >= 2 -> RiskLevel.HIGH
            bounded >= 25 -> RiskLevel.WATCH
            else -> RiskLevel.LOW
        }
        val actions = when (level) {
            RiskLevel.LOW -> listOf("مواصلة المراقبة المحلية فقط")
            RiskLevel.WATCH -> listOf("الاحتفاظ بآخر موقع موثوق", "طلب تحديث موقع جديد قبل أي استنتاج")
            RiskLevel.HIGH -> listOf("عرض تنبيه للمستخدم للتأكيد", "تجهيز رسالة استغاثة دون إرسالها تلقائياً")
            RiskLevel.CRITICAL -> listOf("طلب تأكيد بشري فوري", "إظهار جهة الاتصال والموقع وهامش الخطأ")
        }
        return RiskAssessment(bounded.toInt(), level, confidence, reasons, actions, true)
    }
}
