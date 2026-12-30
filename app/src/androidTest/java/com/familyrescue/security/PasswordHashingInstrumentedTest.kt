package com.familyrescue.security

import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class PasswordHashingInstrumentedTest {

    @Test
    fun hashVerifiesOnlyTheOriginalPassword() {
        val storedHash = PasswordHashing.hashPassword("correct-password")

        assertTrue(PasswordHashing.verifyPassword("correct-password", storedHash))
        assertFalse(PasswordHashing.verifyPassword("wrong-password", storedHash))
    }

    @Test
    fun malformedHashIsRejected() {
        assertFalse(PasswordHashing.verifyPassword("any-password", "not-a-valid-hash"))
    }
}
