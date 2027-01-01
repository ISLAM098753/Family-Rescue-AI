package com.familyrescue.emergency

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.familyrescue.data.dao.AppDatabase
import com.familyrescue.security.SecurityManager
import java.net.HttpURLConnection
import java.net.URL

class EmergencyDispatchWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        val dao = AppDatabase.getDatabase(applicationContext).syncRecordDao()
        val now = System.currentTimeMillis()
        var nextDelay = Long.MAX_VALUE
        dao.getDue(now).forEach { record ->
            when {
                record.transport.startsWith("sms:") -> {
                    val outcome = SmsEmergencyTransport.send(applicationContext, record)
                    dao.updateDelivery(record.id, outcome.status, now, outcome.attempts, outcome.nextAttemptAt, outcome.error)
                    if (outcome.status == "failed") nextDelay = minOf(nextDelay, outcome.nextAttemptAt - now)
                }
                record.transport.startsWith("https:") -> {
                    val outcome = HttpEmergencyTransport.send(record, SecurityManager.getSyncSigningKey(applicationContext))
                    dao.updateDelivery(record.id, outcome.status, now, outcome.attempts, outcome.nextAttemptAt, outcome.error)
                    if (outcome.status == "failed") nextDelay = minOf(nextDelay, outcome.nextAttemptAt - now)
                }
            }
        }
        if (nextDelay != Long.MAX_VALUE) EmergencyOutbox.schedule(applicationContext, nextDelay)
        return Result.success()
    }
}

data class TransportOutcome(val status: String, val attempts: Int, val nextAttemptAt: Long = 0, val error: String? = null)

object HttpEmergencyTransport {
    fun send(record: com.familyrescue.data.entity.SyncRecord, key: ByteArray): TransportOutcome {
        val message = SosMessage(
            id = record.messageId, incidentId = record.deviceId, createdAtMs = record.createdAt,
            latitude = null, longitude = null, accuracyMeters = null,
            nonce = record.nonce, attempts = record.attempts,
        )
        return try {
            val endpoint = record.transport.removePrefix("https:")
            val url = URL(endpoint)
            require(url.protocol == "https") { "HTTPS endpoint required" }
            val connection = (url.openConnection() as HttpURLConnection).apply {
                requestMethod = "POST"
                connectTimeout = 8_000
                readTimeout = 8_000
                doOutput = true
                setRequestProperty("Content-Type", "text/plain; charset=utf-8")
                setRequestProperty("X-Rescue-Signature", record.signature)
            }
            val body = "${record.payload}\nsignature=${record.signature}"
            connection.outputStream.use { it.write(body.toByteArray()) }
            val code = connection.responseCode
            if (code in 200..299) {
                val response = connection.inputStream.bufferedReader().use { it.readText() }.trim()
                val acknowledged = response.startsWith("ack;") && SosProtocol.verifyAcknowledgement(response, message, key)
                TransportOutcome(if (acknowledged) "acknowledged" else "sent", record.attempts + 1)
            } else {
                failed(message, "HTTP $code")
            }
        } catch (error: Exception) {
            failed(message, error.message ?: error.javaClass.simpleName)
        }
    }

    private fun failed(message: SosMessage, error: String): TransportOutcome {
        val next = OutboxPolicy.afterTransportResult(message, false, System.currentTimeMillis())
        return TransportOutcome(
            if (next.state == DeliveryState.EXPIRED) "expired" else "failed",
            next.attempts, next.nextAttemptAtMs, error,
        )
    }
}
