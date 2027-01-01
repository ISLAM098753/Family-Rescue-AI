package com.familyrescue.emergency

import android.content.Context
import android.content.Intent
import androidx.core.content.ContextCompat
import com.familyrescue.data.dao.AppDatabase
import com.familyrescue.data.entity.EmergencyEvent
import com.familyrescue.location.EmergencyLocationService
import com.familyrescue.location.LastLocationStore
import com.familyrescue.security.AuditLog
import com.familyrescue.security.DuressPasswordManager
import com.familyrescue.security.SecurityManager
import kotlinx.coroutines.*
import java.util.UUID

object EmergencyManager {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    fun triggerEmergency(context: Context, eventType: String, details: String): String {
        val app = context.applicationContext
        if (eventType == "duress_password") DuressPasswordManager.activateDuressMode(app)
        SecurityManager.getEncryptedPreferences(app).edit().putBoolean("emergency_active", true).apply()
        AuditLog.logEvent(app, eventType, details)
        val now = System.currentTimeMillis()
        val incidentId = UUID.randomUUID().toString()
        SecurityManager.getEncryptedPreferences(app).edit().putString("current_incident_id", incidentId).apply()
        val last = LastLocationStore.read(app)
        val message = SosMessage(
            incidentId = incidentId, createdAtMs = now,
            latitude = last?.latitude, longitude = last?.longitude,
            accuracyMeters = last?.accuracyMeters,
        )
        scope.launch {
            AppDatabase.getDatabase(app).emergencyEventDao().insert(EmergencyEvent(
                eventType = eventType, deviceId = incidentId, timestamp = now,
                latitude = last?.latitude ?: 0.0, longitude = last?.longitude ?: 0.0,
                details = if (last == null) "لا يوجد موقع موثوق بعد" else "الدقة ${last.accuracyMeters}m؛ ${last.source}",
            ))
            EmergencyOutbox.enqueue(app, message)
        }
        try {
            ContextCompat.startForegroundService(app, Intent(app, EmergencyLocationService::class.java))
        } catch (error: Exception) {
            AuditLog.logEvent(app, "location_start_failed", error.message ?: "unknown")
        }
        return incidentId
    }

    fun cancelEmergency(context: Context) {
        val app = context.applicationContext
        DuressPasswordManager.deactivateDuressMode(app)
        SecurityManager.getEncryptedPreferences(app).edit().putBoolean("emergency_active", false).apply()
        app.stopService(Intent(app, EmergencyLocationService::class.java))
        // لا تُحذف الرسائل المخزنة: إلغاء الحالة لا يعني محو الأدلة أو سجل الإرسال.
        AuditLog.logEvent(app, "emergency_cancelled", "أوقفت المتابعة؛ بقي سجل الإرسال والأدلة")
    }
}
