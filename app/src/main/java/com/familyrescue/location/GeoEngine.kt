package com.familyrescue.location

import kotlin.math.*

enum class FixSource(val trust: Double) {
    GPS(1.0), UWB(0.98), WIFI_RTT(0.94), NETWORK(0.70), BLE(0.62), LAST_KNOWN(0.35), MANUAL(0.25)
}

data class LocationSample(
    val latitude: Double,
    val longitude: Double,
    val accuracyMeters: Double,
    val timestampMs: Long,
    val source: FixSource,
)

data class FusedLocation(
    val latitude: Double,
    val longitude: Double,
    val errorRadiusMeters: Double,
    val confidence: Double,
    val sources: Set<FixSource>,
    val timestampMs: Long,
)

data class Guidance(val distanceMeters: Double, val bearingDegrees: Double, val directionAr: String)

/** حسابات جغرافية ودمج متحفظ؛ هامش الخطأ لا يتحسن بلا دليل. */
object GeoEngine {
    private const val EARTH_RADIUS = 6_371_000.0

    fun distanceMeters(aLat: Double, aLon: Double, bLat: Double, bLon: Double): Double {
        val dLat = Math.toRadians(bLat - aLat)
        val dLon = Math.toRadians(bLon - aLon)
        val lat1 = Math.toRadians(aLat)
        val lat2 = Math.toRadians(bLat)
        val h = sin(dLat / 2).pow(2) + cos(lat1) * cos(lat2) * sin(dLon / 2).pow(2)
        return 2 * EARTH_RADIUS * asin(sqrt(h.coerceIn(0.0, 1.0)))
    }

    fun bearingDegrees(aLat: Double, aLon: Double, bLat: Double, bLon: Double): Double {
        val lat1 = Math.toRadians(aLat)
        val lat2 = Math.toRadians(bLat)
        val dLon = Math.toRadians(bLon - aLon)
        val y = sin(dLon) * cos(lat2)
        val x = cos(lat1) * sin(lat2) - sin(lat1) * cos(lat2) * cos(dLon)
        return (Math.toDegrees(atan2(y, x)) + 360) % 360
    }

    fun directionArabic(bearing: Double): String {
        val names = arrayOf("شمال", "شمال شرق", "شرق", "جنوب شرق", "جنوب", "جنوب غرب", "غرب", "شمال غرب")
        return names[(((bearing % 360) + 22.5) / 45).toInt() % 8]
    }

    fun guidance(from: LocationSample, to: LocationSample): Guidance {
        val bearing = bearingDegrees(from.latitude, from.longitude, to.latitude, to.longitude)
        return Guidance(
            distanceMeters(from.latitude, from.longitude, to.latitude, to.longitude),
            bearing,
            directionArabic(bearing),
        )
    }

    fun fuse(samples: List<LocationSample>, nowMs: Long): FusedLocation? {
        val valid = samples.filter {
            it.latitude in -90.0..90.0 && it.longitude in -180.0..180.0 &&
                it.accuracyMeters.isFinite() && it.accuracyMeters > 0 && it.timestampMs <= nowMs
        }
        if (valid.isEmpty()) return null
        val weighted = valid.map { sample ->
            val ageMinutes = ((nowMs - sample.timestampMs).coerceAtLeast(0) / 60_000.0)
            val freshness = exp(-ageMinutes / 30.0)
            val weight = sample.source.trust * freshness / sample.accuracyMeters.pow(2)
            Triple(sample, weight, freshness)
        }.filter { it.second > 0 }
        val total = weighted.sumOf { it.second }
        if (total <= 0) return null
        val lat = weighted.sumOf { it.first.latitude * it.second } / total
        val lon = weighted.sumOf { it.first.longitude * it.second } / total
        val effectiveN = total.pow(2) / weighted.sumOf { it.second.pow(2) }
        val statisticalError = sqrt(weighted.sumOf {
            it.first.accuracyMeters.pow(2) * it.second
        } / total) / sqrt(effectiveN)
        val dispersion = sqrt(weighted.sumOf {
            val d = distanceMeters(lat, lon, it.first.latitude, it.first.longitude)
            d.pow(2) * it.second
        } / total)
        // لا ندّعي دقة أصغر من أفضل حساس حقيقي إلا بدليل استقلال العينات.
        val radius = max(statisticalError + dispersion, valid.minOf { it.accuracyMeters } * 0.8)
        val agreement = (1.0 - (dispersion / (radius + 1.0))).coerceIn(0.0, 1.0)
        val freshness = weighted.maxOf { it.third }
        val confidence = (0.35 + 0.25 * agreement + 0.25 * freshness +
            0.15 * (effectiveN / 3.0).coerceAtMost(1.0)).coerceIn(0.0, 0.99)
        return FusedLocation(lat, lon, radius, confidence, valid.map { it.source }.toSet(), valid.maxOf { it.timestampMs })
    }
}
