package com.familyrescue.bluetooth

import android.Manifest
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothManager as AndroidBluetoothManager
import android.content.Context
import android.content.pm.PackageManager
import androidx.core.content.ContextCompat

object BluetoothManager {

    private var bluetoothAdapter: BluetoothAdapter? = null

    fun initialize(context: Context) {
        bluetoothAdapter = (context.getSystemService(Context.BLUETOOTH_SERVICE) as? AndroidBluetoothManager)?.adapter
    }

    fun isEnabled(): Boolean = try {
        bluetoothAdapter?.isEnabled == true
    } catch (_: SecurityException) {
        false
    }

    fun deviceName(context: Context): String? {
        if (!hasConnectPermission(context)) return null
        return try {
            bluetoothAdapter?.name
        } catch (_: SecurityException) {
            null
        }
    }

    /** قد يعيد Android عنواناً فارغاً أو محجوباً. لا يعتمد النظام عليه كهوية موثوقة. */
    fun address(context: Context): String? {
        if (!hasConnectPermission(context)) return null
        return try {
            bluetoothAdapter?.address
        } catch (_: SecurityException) {
            null
        }
    }

    private fun hasConnectPermission(context: Context): Boolean =
        android.os.Build.VERSION.SDK_INT < android.os.Build.VERSION_CODES.S ||
            ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.BLUETOOTH_CONNECT
            ) == PackageManager.PERMISSION_GRANTED
}
