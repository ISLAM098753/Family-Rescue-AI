package com.familyrescue.emergency

import org.junit.Assert.*
import org.junit.Test

class SosProtocolTest {
    private val key = ByteArray(32) { (it + 1).toByte() }
    private val message = SosMessage(
        id = "message-1", incidentId = "incident-1", createdAtMs = 1000,
        latitude = 24.7136, longitude = 46.6753, accuracyMeters = 12.5, nonce = "nonce-1",
    )

    @Test fun `payload is deterministic and keeps accuracy`() {
        val payload = message.canonicalPayload()
        assertTrue(payload.contains("lat=24.713600"))
        assertTrue(payload.contains("accuracy=12.5"))
        assertEquals(payload, message.canonicalPayload())
    }

    @Test fun `valid acknowledgement moves to acknowledged`() {
        val sent = OutboxPolicy.afterTransportResult(message, true, 2000)
        assertEquals(DeliveryState.SENT, sent.state)
        val ack = SosProtocol.acknowledgement(message, key, "family-phone")
        val acknowledged = OutboxPolicy.acknowledge(sent, SosProtocol.verifyAcknowledgement(ack, message, key))
        assertEquals(DeliveryState.ACKNOWLEDGED, acknowledged.state)
    }

    @Test fun `transport acceptance is not delivery acknowledgement`() {
        val sent = OutboxPolicy.afterTransportResult(message, true, 2000)
        assertEquals(DeliveryState.SENT, sent.state)
        assertNotEquals(DeliveryState.ACKNOWLEDGED, sent.state)
    }

    @Test fun `tampered acknowledgement is rejected`() {
        val ack = SosProtocol.acknowledgement(message, key, "family-phone")
        assertFalse(SosProtocol.verifyAcknowledgement(ack.replace("family-phone", "attacker"), message, key))
        assertFalse(SosProtocol.verifyAcknowledgement(ack, message.copy(nonce = "other"), key))
        assertFalse(SosProtocol.verifyAcknowledgement(ack, message, ByteArray(32)))
    }

    @Test fun `failed transport schedules bounded backoff`() {
        val failed = OutboxPolicy.afterTransportResult(message, false, 10_000)
        assertEquals(DeliveryState.FAILED, failed.state)
        assertEquals(25_000, failed.nextAttemptAtMs)
        assertFalse(OutboxPolicy.isDue(failed, 20_000))
        assertTrue(OutboxPolicy.isDue(failed, 25_000))
    }

    @Test fun `retry queue eventually expires instead of looping forever`() {
        var current = message
        repeat(12) { current = OutboxPolicy.afterTransportResult(current, false, current.nextAttemptAtMs) }
        assertEquals(DeliveryState.EXPIRED, current.state)
        assertFalse(OutboxPolicy.isDue(current, Long.MAX_VALUE))
    }
}
