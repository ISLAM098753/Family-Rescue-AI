package com.familyrescue.emergency

import android.content.Context
import androidx.work.*
import com.familyrescue.data.dao.AppDatabase
import com.familyrescue.data.entity.SyncRecord
import com.familyrescue.security.SecurityManager
import java.util.concurrent.TimeUnit

object EmergencyOutbox {
    suspend fun enqueue(context: Context, message: SosMessage) {
        val dao = AppDatabase.getDatabase(context).syncRecordDao()
        val payload = message.canonicalPayload()
        val signature = SosProtocol.sign(payload, SecurityManager.getSyncSigningKey(context))
        fun record(transport: String, status: String) = SyncRecord(
            recordType = "sos", deviceId = message.incidentId, payload = payload,
            status = status, createdAt = message.createdAtMs, transport = transport,
            messageId = message.id, nonce = message.nonce, signature = signature,
            nextAttemptAt = message.createdAtMs,
        )
        // أولاً نسخة محلية دائمة لا تدّعي الإرسال.
        dao.insert(record("local", "stored"))
        val recipients = dao.trustedSmsRecipients()
        recipients.forEach { dao.insert(record("sms:${it.phoneNumber}", "pending")) }
        SecurityManager.getSyncEndpoint(context)?.let { dao.insert(record("https:$it", "pending")) }
        schedule(context)
    }

    fun schedule(context: Context, delayMs: Long = 0) {
        val request = OneTimeWorkRequestBuilder<EmergencyDispatchWorker>()
            .setInitialDelay(delayMs.coerceAtLeast(0), TimeUnit.MILLISECONDS)
            .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 15, TimeUnit.SECONDS)
            .build()
        WorkManager.getInstance(context).enqueueUniqueWork(
            "family_rescue_sos_dispatch", ExistingWorkPolicy.REPLACE, request,
        )
    }
}
