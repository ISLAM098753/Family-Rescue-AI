package com.familyrescue.emergency

import java.util.Locale
import java.util.UUID
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec

enum class DeliveryState { QUEUED, SENDING, SENT, ACKNOWLEDGED, FAILED, EXPIRED }

data class SosMessage(
    val id: String = UUID.randomUUID().toString(),
    val incidentId: String,
    val createdAtMs: Long,
    val latitude: Double?,
    val longitude: Double?,
    val accuracyMeters: Double?,
    val nonce: String = UUID.randomUUID().toString(),
    val attempts: Int = 0,
    val state: DeliveryState = DeliveryState.QUEUED,
    val nextAttemptAtMs: Long = createdAtMs,
) {
    fun canonicalPayload(): String = listOf(
        "v=1", "id=$id", "incident=$incidentId", "time=$createdAtMs", "nonce=$nonce",
        "lat=${latitude?.let { String.format(Locale.US, "%.6f", it) } ?: "unknown"}",
        "lon=${longitude?.let { String.format(Locale.US, "%.6f", it) } ?: "unknown"}",
        "accuracy=${accuracyMeters?.let { String.format(Locale.US, "%.1f", it) } ?: "unknown"}",
    ).joinToString(";")
}

object SosProtocol {
    fun sign(payload: String, key: ByteArray): String {
        val mac = Mac.getInstance("HmacSHA256")
        mac.init(SecretKeySpec(key, "HmacSHA256"))
        return mac.doFinal(payload.toByteArray(Charsets.UTF_8)).joinToString("") { "%02x".format(it) }
    }

    fun acknowledgement(message: SosMessage, key: ByteArray, receiverId: String): String {
        val body = "ack;id=${message.id};nonce=${message.nonce};receiver=$receiverId"
        return "$body;signature=${sign(body, key)}"
    }

    fun verifyAcknowledgement(ack: String, message: SosMessage, key: ByteArray): Boolean {
        val parts = ack.split(';').associate {
            val split = it.indexOf('=')
            if (split < 0) it to "" else it.substring(0, split) to it.substring(split + 1)
        }
        if (parts["id"] != message.id || parts["nonce"] != message.nonce) return false
        val signature = parts["signature"] ?: return false
        val body = ack.substringBeforeLast(";signature=")
        return SosProtocol.sign(body, key) == signature
    }
}

/** إعادة محاولة محدودة بتراجع أُسّي؛ النجاح لا يعني وصولاً ولا استلاماً. */
object OutboxPolicy {
    private val delaysMs = longArrayOf(0, 15_000, 60_000, 300_000, 900_000, 3_600_000)

    fun afterTransportResult(message: SosMessage, acceptedByTransport: Boolean, nowMs: Long): SosMessage {
        if (acceptedByTransport) return message.copy(state = DeliveryState.SENT, attempts = message.attempts + 1)
        val attempts = message.attempts + 1
        if (attempts >= 12) return message.copy(state = DeliveryState.EXPIRED, attempts = attempts)
        val delay = delaysMs[attempts.coerceAtMost(delaysMs.lastIndex)] *
            (1L shl (attempts / delaysMs.size).coerceAtMost(2))
        return message.copy(
            state = DeliveryState.FAILED,
            attempts = attempts,
            nextAttemptAtMs = nowMs + delay,
        )
    }

    fun acknowledge(message: SosMessage, validAck: Boolean): SosMessage =
        if (validAck) message.copy(state = DeliveryState.ACKNOWLEDGED) else message

    fun isDue(message: SosMessage, nowMs: Long): Boolean =
        (message.state == DeliveryState.QUEUED || message.state == DeliveryState.FAILED) &&
            message.nextAttemptAtMs <= nowMs
}
