package com.familyrescue.emergency

import android.content.Context
import com.familyrescue.security.DuressPasswordManager
import com.familyrescue.security.AuditLog

object EmergencyManager {

    fun triggerEmergency(
        context: Context,
        eventType: String,
        details: String
    ) {
        // تسجيل الحدث في سجل التدقيق
        AuditLog.logEvent(context, eventType, details)

        // تفعيل وضع الطوارئ إذا كانت كلمة استغاثة
        if (eventType == "duress_password") {
            DuressPasswordManager.activateDuressMode(context)
        }

        // إرسال تنبيه للأجهزة العائلية الموثوقة (يتم تنفيذه عبر SyncManager)
    }

    fun cancelEmergency(context: Context) {
        DuressPasswordManager.deactivateDuressMode(context)
        AuditLog.logEvent(context, "emergency_cancelled", "تم إلغاء وضع الطوارئ من قبل المستخدم")
    }
}
