package com.familyrescue.admin

import android.app.admin.DeviceAdminReceiver
import android.content.Context
import android.content.Intent
import com.familyrescue.security.AuditLog

/** يحتاج تفعيلاً صريحاً؛ وجود المكوّن لا يجعل التطبيق Device Owner. */
class FamilyRescueDeviceAdminReceiver : DeviceAdminReceiver() {
    override fun onEnabled(context: Context, intent: Intent) {
        AuditLog.logEvent(context, "device_admin_enabled", "تم تفعيل مدير الجهاز بموافقة المستخدم")
    }

    override fun onDisabled(context: Context, intent: Intent) {
        AuditLog.logEvent(context, "device_admin_disabled", "انخفضت حماية منع التعطيل")
    }
}
