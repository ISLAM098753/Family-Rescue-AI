package com.familyrescue.security

import android.util.Base64
import java.security.MessageDigest
import java.security.SecureRandom
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec

object PasswordHashing {

    private const val ITERATIONS = 100_000
    private const val KEY_LENGTH = 256
    private const val SALT_LENGTH = 16

    fun deriveKey(password: String, salt: ByteArray): ByteArray {
        val spec = PBEKeySpec(password.toCharArray(), salt, ITERATIONS, KEY_LENGTH)
        return try {
            SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")
                .generateSecret(spec)
                .encoded
        } finally {
            spec.clearPassword()
        }
    }

    fun generateSalt(): ByteArray = ByteArray(SALT_LENGTH).also {
        SecureRandom().nextBytes(it)
    }

    fun hashPassword(password: String): String {
        val salt = generateSalt()
        val derived = deriveKey(password, salt)
        val combined = salt + derived
        return Base64.encodeToString(combined, Base64.NO_WRAP)
    }

    fun verifyPassword(inputPassword: String, storedHash: String): Boolean {
        return try {
            val combined = Base64.decode(storedHash, Base64.NO_WRAP)
            if (combined.size <= SALT_LENGTH) return false
            val salt = combined.copyOfRange(0, SALT_LENGTH)
            val storedDerived = combined.copyOfRange(SALT_LENGTH, combined.size)
            val inputDerived = deriveKey(inputPassword, salt)
            MessageDigest.isEqual(storedDerived, inputDerived)
        } catch (_: IllegalArgumentException) {
            false
        }
    }
}
