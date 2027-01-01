package com.familyrescue.location

import org.junit.Assert.*
import org.junit.Test

class GeoEngineTest {
    private val now = 1_700_000_000_000L
    private fun sample(lat: Double = 24.7136, lon: Double = 46.6753, accuracy: Double = 10.0, age: Long = 0, source: FixSource = FixSource.GPS) =
        LocationSample(lat, lon, accuracy, now - age, source)

    @Test fun `identical coordinates have zero distance`() =
        assertEquals(0.0, GeoEngine.distanceMeters(24.0, 46.0, 24.0, 46.0), 0.001)

    @Test fun `one latitude degree is approximately 111 kilometres`() {
        val distance = GeoEngine.distanceMeters(0.0, 0.0, 1.0, 0.0)
        assertEquals(111_195.0, distance, 200.0)
    }

    @Test fun `bearing and Arabic direction are correct`() {
        val guidance = GeoEngine.guidance(sample(0.0, 0.0), sample(0.0, 1.0))
        assertEquals(90.0, guidance.bearingDegrees, 0.01)
        assertEquals("شرق", guidance.directionAr)
    }

    @Test fun `fusion rejects impossible coordinates and future timestamps`() {
        assertNull(GeoEngine.fuse(listOf(sample(200.0, 0.0)), now))
        assertNull(GeoEngine.fuse(listOf(sample().copy(timestampMs = now + 1000)), now))
    }

    @Test fun `fusion keeps explicit error radius and source set`() {
        val fused = GeoEngine.fuse(listOf(sample(accuracy = 8.0), sample(24.71361, 46.67531, 12.0, source = FixSource.NETWORK)), now)
        assertNotNull(fused)
        assertTrue(fused!!.errorRadiusMeters >= 6.4)
        assertTrue(fused.confidence in 0.0..0.99)
        assertEquals(setOf(FixSource.GPS, FixSource.NETWORK), fused.sources)
    }

    @Test fun `stale last known sample has lower confidence than fresh GPS`() {
        val fresh = GeoEngine.fuse(listOf(sample()), now)!!
        val stale = GeoEngine.fuse(listOf(sample(age = 3_600_000, source = FixSource.LAST_KNOWN)), now)!!
        assertTrue(stale.confidence < fresh.confidence)
        assertTrue(fusedTimestampIsHonest(stale, now - 3_600_000))
    }

    private fun fusedTimestampIsHonest(fused: FusedLocation, expected: Long) = fused.timestampMs == expected
}
