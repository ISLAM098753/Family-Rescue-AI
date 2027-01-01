package com.familyrescue.location

import android.content.Context
import com.familyrescue.security.SecurityManager

/** آخر موقع موثوق مع دقته ومصدره ووقته؛ لا تُخترع دقة عند غياب الموقع. */
object LastLocationStore {
    fun save(context: Context, sample: LocationSample) {
        SecurityManager.getEncryptedPreferences(context).edit()
            .putString("last_lat", sample.latitude.toString())
            .putString("last_lon", sample.longitude.toString())
            .putString("last_accuracy", sample.accuracyMeters.toString())
            .putLong("last_location_time", sample.timestampMs)
            .putString("last_location_source", sample.source.name)
            .apply()
    }

    fun read(context: Context): LocationSample? {
        val prefs = SecurityManager.getEncryptedPreferences(context)
        val lat = prefs.getString("last_lat", null)?.toDoubleOrNull() ?: return null
        val lon = prefs.getString("last_lon", null)?.toDoubleOrNull() ?: return null
        val accuracy = prefs.getString("last_accuracy", null)?.toDoubleOrNull() ?: return null
        val time = prefs.getLong("last_location_time", 0L)
        if (time <= 0 || accuracy <= 0) return null
        val source = runCatching {
            FixSource.valueOf(prefs.getString("last_location_source", "LAST_KNOWN")!!)
        }.getOrDefault(FixSource.LAST_KNOWN)
        return LocationSample(lat, lon, accuracy, time, source)
    }
}
