package com.familyrescue.security

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class PasswordHashingTest {

    @Test
    fun deriveKey_isDeterministicForSamePasswordAndSalt() {
        val salt = ByteArray(16) { it.toByte() }
        val first = PasswordHashing.deriveKey("correct horse battery staple", salt)
        val second = PasswordHashing.deriveKey("correct horse battery staple", salt)

        assertEquals(32, first.size)
        assertTrue(first.contentEquals(second))
    }

    @Test
    fun deriveKey_differsForDifferentSalt() {
        val saltA = ByteArray(16) { 1 }
        val saltB = ByteArray(16) { 2 }

        val a = PasswordHashing.deriveKey("same-password", saltA)
        val b = PasswordHashing.deriveKey("same-password", saltB)

        assertFalse(a.contentEquals(b))
    }

    @Test
    fun deriveKey_differsForDifferentPassword() {
        val salt = ByteArray(16) { 7 }

        val normal = PasswordHashing.deriveKey("normal-password", salt)
        val duress = PasswordHashing.deriveKey("duress-password", salt)

        assertFalse(normal.contentEquals(duress))
    }

    @Test
    fun generateSalt_returns16DifferentBytes() {
        val saltA = PasswordHashing.generateSalt()
        val saltB = PasswordHashing.generateSalt()

        assertEquals(16, saltA.size)
        assertFalse(saltA.contentEquals(saltB))
    }
}
