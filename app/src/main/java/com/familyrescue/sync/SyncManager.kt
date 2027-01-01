package com.familyrescue.sync

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import com.familyrescue.data.dao.AppDatabase
import com.familyrescue.data.entity.SyncRecord
import com.familyrescue.emergency.EmergencyOutbox
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

/** واجهة توافق للكود القديم؛ تخزن فعلياً وتجدول العامل ولا تحاكي نجاحاً. */
object SyncManager {
    @Volatile private var isSyncing = false

    fun syncRecords(context: Context, records: List<SyncRecord>) {
        if (isSyncing) return
        isSyncing = true
        CoroutineScope(Dispatchers.IO).launch {
            try {
                val dao = AppDatabase.getDatabase(context).syncRecordDao()
                records.forEach { record -> dao.insert(record.copy(id = 0)) }
                EmergencyOutbox.schedule(context)
            } finally {
                isSyncing = false
            }
        }
    }

    fun queueForSync(context: Context, recordType: String, deviceId: String, payload: String) {
        CoroutineScope(Dispatchers.IO).launch {
            AppDatabase.getDatabase(context).syncRecordDao().insert(SyncRecord(
                recordType = recordType, deviceId = deviceId, payload = payload,
                transport = "local", status = "stored",
            ))
        }
    }

    /** شبكة نشطة بلا إنترنت مُتحقق منه لا تُعد Online. */
    fun isOnline(context: Context): Boolean {
        val manager = context.getSystemService(ConnectivityManager::class.java) ?: return false
        val network = manager.activeNetwork ?: return false
        val capabilities = manager.getNetworkCapabilities(network) ?: return false
        return capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) &&
            capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)
    }
}
