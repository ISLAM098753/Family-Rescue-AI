package com.familyrescue.admin

import android.app.admin.DeviceAdminReceiver
import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.util.Log

class FamilyRescueDeviceAdminReceiver : DeviceAdminReceiver() {

    override fun onEnabled(context: Context, intent: Intent) {
        Log.i(TAG, "device policy enabled")
        val dpm = context.getSystemService(DevicePolicyManager::class.java) ?: return
        val me = ComponentName(context, FamilyRescueDeviceAdminReceiver::class.java)

        // منع إلغاء تثبيت التطبيق ومنع تعطيله من الإعدادات
        dpm.setUninstallBlocked(me, context.packageName, true)
        dpm.addUserRestriction(me, DevicePolicyManager.DISALLOW_SAFE_BOOT)
        dpm.addUserRestriction(me, DevicePolicyManager.DISALLOW_FACTORY_RESET)
        dpm.addUserRestriction(me, DevicePolicyManager.DISALLOW_UNINSTALL_APPS)
        dpm.addUserRestriction(me, DevicePolicyManager.DISALLOW_CONFIG_VPN)

        // شاشة القفل: يبقى كاملاً أثناء وضع الاستغاثة
        dpm.setKeyguardDisabledFeatures(
            me,
            DevicePolicyManager.KEYGUARD_DISABLE_CAMERA or
                DevicePolicyManager.KEYGUARD_DISABLE_TRUST_AGENTS
        )
    }

    override fun onDisableRequested(context: Context, intent: Intent): Intent {
        // الرد الافتراضي: تحذير للمستخدم، لا إسقاط صامت للحماية
        return Intent().putExtra(EXTRA_DISABLE_MESSAGE, "ستُفقد عائلتك قناة الطوارئ.")
    }

    override fun onDisabled(context: Context, intent: Intent) {
        Log.w(TAG, "device policy disabled — protection degraded")
    }

    companion object {
        private const val TAG = "FamilyRescueAdmin"
    }
}
