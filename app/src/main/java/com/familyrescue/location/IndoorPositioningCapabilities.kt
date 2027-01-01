package com.familyrescue.location

import android.content.Context
import android.content.pm.PackageManager
import android.net.wifi.rtt.WifiRttManager
import android.os.Build

data class IndoorCapabilities(
    val wifiRttHardware: Boolean,
    val wifiRttAvailableNow: Boolean,
    val uwbHardware: Boolean,
    val bleHardware: Boolean,
    val explanation: String,
)

/** فحص العتاد فقط؛ لا يولّد موقعاً ولا يَعِد بدقة داخلية بلا مراسٍ معروفة. */
object IndoorPositioningCapabilities {
    fun inspect(context: Context): IndoorCapabilities {
        val pm = context.packageManager
        val rtt = Build.VERSION.SDK_INT >= 28 && pm.hasSystemFeature(PackageManager.FEATURE_WIFI_RTT)
        val rttAvailable = if (rtt && Build.VERSION.SDK_INT >= 28) {
            runCatching { context.getSystemService(WifiRttManager::class.java)?.isAvailable == true }.getOrDefault(false)
        } else false
        val uwb = Build.VERSION.SDK_INT >= 29 && pm.hasSystemFeature("android.hardware.uwb")
        val ble = pm.hasSystemFeature(PackageManager.FEATURE_BLUETOOTH_LE)
        return IndoorCapabilities(rtt, rttAvailable, uwb, ble,
            "Wi-Fi RTT يحتاج ثلاث نقاط وصول أو أكثر ومواقعها/خريطة المبنى؛ UWB يحتاج مراسي متوافقة؛ RSSI للبلوتوث مؤشر قرب لا إحداثيات.")
    }
}
