package com.familyrescue.security

import org.junit.Assert.*
import org.junit.Test

class UnlockPolicyTest {
    private val normal = PasswordHashing.hashPassword("normal-7391")
    private val duress = PasswordHashing.hashPassword("rescue-4213")

    @Test fun `normal password selects normal mode`() =
        assertEquals(UnlockKind.NORMAL, UnlockPolicy.decide("normal-7391", normal, duress))

    @Test fun `duress password selects duress mode`() =
        assertEquals(UnlockKind.DURESS, UnlockPolicy.decide("rescue-4213", normal, duress))

    @Test fun `wrong password is rejected`() =
        assertEquals(UnlockKind.REJECTED, UnlockPolicy.decide("incorrect", normal, duress))

    @Test fun `corrupt records never crash verification`() {
        assertFalse(PasswordHashing.verifyPassword("anything", "broken"))
        assertFalse(PasswordHashing.verifyPassword("anything", "$$"))
        assertFalse(PasswordHashing.verifyPassword("anything", "AAAA\$BBBB"))
        assertFalse(PasswordHashing.verifyPassword("anything", "ــــ\$ــــ"))
        assertFalse(PasswordHashing.verifyPassword("anything", null))
        assertEquals(UnlockKind.REJECTED, UnlockPolicy.decide("normal-7391", "broken", "also-broken"))
    }

    @Test fun `base64 codec matches standard vectors`() {
        assertEquals("Zg==", Base64Codec.encode("f".toByteArray()))
        assertEquals("Zm8=", Base64Codec.encode("fo".toByteArray()))
        assertEquals("Zm9v", Base64Codec.encode("foo".toByteArray()))
        assertArrayEquals("foobar".toByteArray(), Base64Codec.decode("Zm9vYmFy"))
    }

    @Test fun `stored hashes have equal shape and no plaintext`() {
        assertEquals(normal.length, duress.length)
        assertFalse(normal.contains("normal-7391"))
        assertFalse(duress.contains("rescue-4213"))
    }

    @Test fun `five failures lock attempts and timeout unlocks`() {
        val gate = AttemptGate(maxAttempts = 5, lockDurationMs = 30_000)
        repeat(5) {
            assertNull(gate.beforeAttempt(1_000 + it.toLong()))
            gate.onResult(UnlockKind.REJECTED, 1_000)
        }
        assertEquals(UnlockKind.LOCKED, gate.beforeAttempt(2_000))
        assertNull(gate.beforeAttempt(31_001))
    }

    @Test fun `successful unlock clears failures`() {
        val gate = AttemptGate()
        repeat(4) { gate.onResult(UnlockKind.REJECTED, 0) }
        gate.onResult(UnlockKind.DURESS, 0)
        gate.onResult(UnlockKind.REJECTED, 0)
        assertNull(gate.beforeAttempt(0))
    }
}
