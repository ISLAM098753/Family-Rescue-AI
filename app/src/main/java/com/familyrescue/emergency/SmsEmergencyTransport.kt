package com.familyrescue.emergency

import android.app.Activity
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.telephony.SmsManager
import com.familyrescue.data.dao.AppDatabase
import com.familyrescue.data.entity.SyncRecord
import com.familyrescue.security.AuditLog
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

object SmsEmergencyTransport {
    const val SENT = "com.familyrescue.SOS_SMS_SENT"
    const val DELIVERED = "com.familyrescue.SOS_SMS_DELIVERED"

    fun send(context: Context, record: SyncRecord): TransportOutcome {
        return try {
            val recipient = record.transport.removePrefix("sms:")
            require(recipient.isNotBlank()) { "Missing SMS recipient" }
            val manager = if (Build.VERSION.SDK_INT >= 23) context.getSystemService(SmsManager::class.java)
                else @Suppress("DEPRECATION") SmsManager.getDefault()
            val parts = manager.divideMessage("${record.payload}\nsig=${record.signature.take(16)}")
            val sent = parts.mapIndexed { index, _ -> pending(context, SENT, record.id, index) }
            val delivered = parts.mapIndexed { index, _ -> pending(context, DELIVERED, record.id, index + 1000) }
            manager.sendMultipartTextMessage(recipient, null, parts, ArrayList(sent), ArrayList(delivered))
            // هذا يعني بدء التسليم لشبكة الاتصال فقط، وليس وصول الرسالة.
            TransportOutcome("sending", record.attempts + 1)
        } catch (error: Exception) {
            val message = SosMessage(
                id = record.messageId, incidentId = record.deviceId, createdAtMs = record.createdAt,
                latitude = null, longitude = null, accuracyMeters = null,
                nonce = record.nonce, attempts = record.attempts,
            )
            val next = OutboxPolicy.afterTransportResult(message, false, System.currentTimeMillis())
            TransportOutcome(if (next.state == DeliveryState.EXPIRED) "expired" else "failed", next.attempts, next.nextAttemptAtMs, error.message)
        }
    }

    private fun pending(context: Context, action: String, recordId: Int, part: Int): PendingIntent {
        val intent = Intent(action).setPackage(context.packageName)
            .putExtra("recordId", recordId).putExtra("part", part)
        return PendingIntent.getBroadcast(
            context, recordId * 2000 + part, intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
    }
}

class SosStatusReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val recordId = intent.getIntExtra("recordId", -1)
        if (recordId < 0) return
        val pending = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try {
                val dao = AppDatabase.getDatabase(context).syncRecordDao()
                val record = dao.getById(recordId) ?: return@launch
                val now = System.currentTimeMillis()
                when (intent.action) {
                    SmsEmergencyTransport.SENT -> {
                        val ok = resultCode == Activity.RESULT_OK
                        dao.updateDelivery(
                            recordId, if (ok) "sent" else "failed", now, record.attempts,
                            if (ok) 0 else now + 60_000, if (ok) null else "SMS radio result $resultCode",
                        )
                        if (!ok) EmergencyOutbox.schedule(context, 60_000)
                    }
                    SmsEmergencyTransport.DELIVERED -> {
                        // تقرير تسليم شبكة SMS، لا يثبت أن الشخص قرأ الرسالة.
                        dao.updateDelivery(recordId, "acknowledged", now, record.attempts, 0, null)
                    }
                }
                AuditLog.logEvent(context, "sms_status", "${intent.action}:$resultCode")
            } finally {
                pending.finish()
            }
        }
    }
}
