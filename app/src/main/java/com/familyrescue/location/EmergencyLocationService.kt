package com.familyrescue.location

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.location.Location
import android.os.Build
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import com.familyrescue.security.AuditLog
import com.familyrescue.ai.RiskMonitor
import com.google.android.gms.location.*

class EmergencyLocationService : Service() {
    private lateinit var fused: FusedLocationProviderClient
    private var callback: LocationCallback? = null

    override fun onCreate() {
        super.onCreate()
        fused = LocationServices.getFusedLocationProviderClient(this)
        createNotificationChannel()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val notification = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(com.familyrescue.R.drawable.ic_stat_location)
            .setContentTitle("Family Rescue AI")
            .setContentText("حفظ موقع الطوارئ ودقته مفعّل")
            .setOngoing(true)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .build()
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION)
            } else startForeground(NOTIFICATION_ID, notification)
        } catch (_: Exception) {
            AuditLog.logEvent(this, "location_service_denied", "تعذر بدء خدمة الموقع الأمامية")
            stopSelf(startId)
            return START_NOT_STICKY
        }
        startUpdates()
        return START_STICKY
    }

    private fun hasLocationPermission(): Boolean =
        ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
            ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED

    private fun startUpdates() {
        if (!hasLocationPermission()) {
            AuditLog.logEvent(this, "location_permission_missing", "لم تبدأ تحديثات الموقع")
            return
        }
        try {
            fused.lastLocation.addOnSuccessListener { location ->
                if (location != null) save(location, FixSource.LAST_KNOWN)
            }
            val request = LocationRequest.Builder(Priority.PRIORITY_HIGH_ACCURACY, 15_000L)
                .setMinUpdateDistanceMeters(10f)
                .setMinUpdateIntervalMillis(5_000L)
                .setMaxUpdateAgeMillis(0L)
                .build()
            val locationCallback = object : LocationCallback() {
                override fun onLocationResult(result: LocationResult) {
                    val location = result.lastLocation ?: return
                    val source = when (location.provider?.lowercase()) {
                        "gps" -> FixSource.GPS
                        "network" -> FixSource.NETWORK
                        else -> if (location.hasAccuracy() && location.accuracy <= 20) FixSource.GPS else FixSource.NETWORK
                    }
                    save(location, source)
                }
            }
            callback = locationCallback
            fused.requestLocationUpdates(request, locationCallback, Looper.getMainLooper())
        } catch (_: SecurityException) {
            AuditLog.logEvent(this, "location_permission_revoked", "أوقفت التحديثات")
        }
    }

    private fun save(location: Location, source: FixSource) {
        val accuracy = if (location.hasAccuracy()) location.accuracy.toDouble() else 10_000.0
        LastLocationStore.save(this, LocationSample(
            location.latitude, location.longitude, accuracy,
            if (location.time > 0) location.time else System.currentTimeMillis(), source,
        ))
        RiskMonitor.observe(this, location, accuracy)
    }

    override fun onDestroy() {
        callback?.let { fused.removeLocationUpdates(it) }
        callback = null
        super.onDestroy()
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val channel = NotificationChannel(CHANNEL_ID, "طوارئ Family Rescue AI", NotificationManager.IMPORTANCE_LOW)
        getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
    }

    private companion object {
        const val CHANNEL_ID = "emergency_location"
        const val NOTIFICATION_ID = 1001
    }
}
