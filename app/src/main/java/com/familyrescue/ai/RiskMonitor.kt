package com.familyrescue.ai

import android.content.Context
import android.location.Location
import com.familyrescue.security.AuditLog
import com.familyrescue.security.SecurityManager

/** خط أساس محلي يتعلم من سرعة GPS الفعلية ولا يرسل تنبيهاً تلقائياً. */
object RiskMonitor {
    fun observe(context: Context, location: Location, accuracy: Double) {
        val prefs = SecurityManager.getEncryptedPreferences(context)
        var baseline = PersonalBaseline(
            meanSpeedKph = prefs.getFloat("risk_mean_speed", 4.5f).toDouble(),
            speedVariance = prefs.getFloat("risk_speed_variance", 9f).toDouble(),
            samples = prefs.getInt("risk_samples", 0),
        )
        // غياب سرعة GPS ليس دليلاً على السكون.
        if (!location.hasSpeed() || location.speed < 0) return
        val speedKph = location.speed * 3.6
        val assessment = RiskAssessmentEngine.assess(RiskSignals(
            speedKph = speedKph, locationAccuracyMeters = accuracy,
            connectionGapMinutes = 0.0, routeDeviationMeters = 0.0,
        ), baseline)
        baseline = baseline.update(speedKph)
        prefs.edit()
            .putFloat("risk_mean_speed", baseline.meanSpeedKph.toFloat())
            .putFloat("risk_speed_variance", baseline.speedVariance.toFloat())
            .putInt("risk_samples", baseline.samples)
            .putInt("risk_last_score", assessment.score)
            .putString("risk_last_level", assessment.level.name)
            .putFloat("risk_last_confidence", assessment.confidence.toFloat())
            .apply()
        if (assessment.level != RiskLevel.LOW) {
            AuditLog.logEvent(context, "risk_indicator",
                "${assessment.level}; score=${assessment.score}; confidence=${assessment.confidence}; لا إرسال تلقائي")
        }
    }
}
