package com.familyrescue.security

import android.content.Context
import java.util.Date

object AuditLog {

    private const val LOG_KEY_PREFIX = "audit_log_"

    fun logEvent(context: Context, eventType: String, details: String) {
        val timestamp = java.lang.System.currentTimeMillis()
        val logEntry = "[$timestamp] $eventType: $details"
        val prefs = SecurityManager.getEncryptedPreferences(context)
        val key = "$LOG_KEY_PREFIX$timestamp"
        prefs.edit().putString(key, logEntry).apply()
    }

    fun getRecentLogs(context: Context, limit: Int = 50): List<String> {
        val prefs = SecurityManager.getEncryptedPreferences(context)
        val allKeys = prefs.all.keys.filter { it.startsWith(LOG_KEY_PREFIX) }
        return allKeys.sortedByDescending { it }
            .take(limit)
            .mapNotNull { prefs.getString(it, null) }
    }
}
