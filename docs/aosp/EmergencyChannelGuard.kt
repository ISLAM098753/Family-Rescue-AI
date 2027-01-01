package com.familyrescue.system

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.os.Process
import java.net.Socket

/**
 * عزل شبكة التطبيقات مع إبقاء قناة طوارئ حقيقية.
 *
 * لا يُنفَّذ هذا الملف من تطبيق عادي: setUidPolicy يتطلب
 * MANAGE_NETWORK_POLICY (مميزة/موقّعة بمفتاح المنصة).
 */
class EmergencyChannelGuard(context: Context) {

    private val cm = context.getSystemService(ConnectivityManager::class.java)
    private val pkg = context.packageName

    /** كل UID في النظام يُرفض، عدا قائمة القناة الطوارئ وحزمة النظام. */
    fun isolateAllApps(emergencyUids: Set<Int>) {
        val pm = context.packageManager
        for (info in pm.getInstalledPackages(0)) {
            val uid = info.applicationInfo?.uid ?: continue
            if (uid < Process.FIRST_APPLICATION_UID) continue   // خدمات النظام لا تُعزل
            if (uid in emergencyUids) continue
            if (info.packageName == pkg) continue               // حماية ذاتية
            if (isEmergencyCarrier(info.packageName)) continue  // حامل الاستغاثة
            setPolicy(uid, NetworkPolicyManagerHelper.POLICY_REJECTED)
        }
    }

    /**
     * شبكة طوارئ مستقلة: غير مقيدة، لا VPN، قابلة للقياس.
     * تُستخدم لربط مُرسِل الاستغاثة فقط، ولا تظهر أيقونة في شريط الحالة.
     */
    fun requestEmergencyNetwork(onReady: (Network) -> Unit) {
        val request = NetworkRequest.Builder()
            .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
            .addCapability(NetworkCapabilities.NET_CAPABILITY_NOT_VPN)
            .addCapability(NetworkCapabilities.NET_CAPABILITY_NOT_RESTRICTED)
            .addCapability(NetworkCapabilities.NET_CAPABILITY_TRUSTED)
            .build()

        cm.requestNetwork(request, object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) {
                // bindProcessToNetwork يعزل عملية الاستغاثة عن أي عزل لاحق
                cm.bindProcessToNetwork(network)
                onReady(network)
            }
        }, android.os.Handler(context.mainLooper))
    }

    /** مُرسِل حيّ لا يمر عبر نفق أي تطبيق آخر. */
    fun emergencySocket(): Socket = Socket().also { cm.bindSocketToNetwork(it, activeEmergencyNetwork()) }

    private fun isEmergencyCarrier(packageName: String): Boolean =
        packageName in setOf("com.familyrescue", "com.android.phone", "com.android.shell")
}
