package com.familyrescue.ai

import org.junit.Assert.*
import org.junit.Test

class RiskAssessmentEngineTest {
    private val trained = (0 until 40).fold(PersonalBaseline()) { baseline, _ -> baseline.update(4.5) }

    @Test fun `manual SOS bypasses probabilistic scoring`() {
        val result = RiskAssessmentEngine.assess(RiskSignals(speedKph = 0.0, manualSos = true), PersonalBaseline())
        assertEquals(RiskLevel.CRITICAL, result.level)
        assertEquals(100, result.score)
        assertFalse(result.requiresHumanConfirmation)
    }

    @Test fun `duress unlock is explicit not a prediction`() {
        val result = RiskAssessmentEngine.assess(RiskSignals(speedKph = 0.0, duressUnlock = true), trained)
        assertEquals(1.0, result.confidence, 0.0)
        assertFalse(result.requiresHumanConfirmation)
    }

    @Test fun `ordinary walking stays low`() {
        val result = RiskAssessmentEngine.assess(RiskSignals(speedKph = 4.4), trained)
        assertEquals(RiskLevel.LOW, result.level)
        assertTrue(result.reasons.isEmpty())
    }

    @Test fun `speed anomaly needs enough baseline samples`() {
        val result = RiskAssessmentEngine.assess(RiskSignals(speedKph = 80.0), PersonalBaseline(samples = 2))
        assertTrue(result.reasons.none { it.contains("سرعة") })
    }

    @Test fun `multiple independent indicators raise risk but never auto send`() {
        val result = RiskAssessmentEngine.assess(
            RiskSignals(speedKph = 75.0, routeDeviationMeters = 2400.0, connectionGapMinutes = 50.0, failedUnlocks = 5),
            trained,
        )
        assertTrue(result.score > 40)
        assertTrue(result.level == RiskLevel.HIGH || result.level == RiskLevel.CRITICAL)
        assertTrue(result.requiresHumanConfirmation)
        assertTrue(result.reasons.size >= 3)
    }

    @Test fun `poor location accuracy suppresses confidence`() {
        val good = RiskAssessmentEngine.assess(RiskSignals(speedKph = 75.0, routeDeviationMeters = 2400.0), trained)
        val poor = RiskAssessmentEngine.assess(RiskSignals(speedKph = 75.0, routeDeviationMeters = 2400.0, locationAccuracyMeters = 900.0), trained)
        assertTrue(poor.confidence < good.confidence)
        assertTrue(poor.score <= good.score)
    }

    @Test fun `baseline rejects impossible sensor values`() {
        val before = trained
        assertEquals(before, before.update(-4.0))
        assertEquals(before, before.update(Double.NaN))
        assertEquals(before, before.update(1000.0))
    }
}
