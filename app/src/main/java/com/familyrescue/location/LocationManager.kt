package com.familyrescue.location

import android.content.Context
import com.google.android.gms.location.FusedLocationProviderClient
import com.google.android.gms.location.LocationServices
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Deferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.tasks.await

data class FamilyLocation(
    val deviceId: String,
    val latitude: Double,
    val longitude: Double,
    val accuracy: Float,
    val timestamp: Long,
    val provider: String
)

object LocationManager {

    @Volatile
    private var fusedLocationClient: FusedLocationProviderClient? = null

    fun initialize(context: Context) {
        fusedLocationClient = LocationServices.getFusedLocationProviderClient(
            context.applicationContext
        )
    }

    fun getLastKnownLocation(context: Context): Deferred<FamilyLocation?> =
        CoroutineScope(Dispatchers.IO).async {
            try {
                val location = fusedLocationClient?.lastLocation?.await() ?: return@async null
                FamilyLocation(
                    deviceId = android.provider.Settings.Secure.getString(
                        context.contentResolver,
                        android.provider.Settings.Secure.ANDROID_ID
                    ) ?: "unknown",
                    latitude = location.latitude,
                    longitude = location.longitude,
                    accuracy = location.accuracy,
                    timestamp = location.time,
                    provider = location.provider ?: "unknown"
                )
            } catch (_: SecurityException) {
                null
            } catch (_: Exception) {
                null
            }
        }
}
