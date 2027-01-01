package com.familyrescue.security

import java.security.MessageDigest
import java.security.SecureRandom
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec

/** PBKDF2-HMAC-SHA256. صيغة التخزين: base64(salt)$base64(hash). */
object PasswordHashing {
    private const val ITERATIONS = 100_000
    private const val KEY_LENGTH = 256
    private const val SALT_LENGTH = 16

    fun deriveKey(password: String, salt: ByteArray): ByteArray {
        val spec = PBEKeySpec(password.toCharArray(), salt, ITERATIONS, KEY_LENGTH)
        return try {
            SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")
                .generateSecret(spec).encoded
        } finally {
            spec.clearPassword()
        }
    }

    fun generateSalt(): ByteArray = ByteArray(SALT_LENGTH).also {
        SecureRandom().nextBytes(it)
    }

    fun hashPassword(password: String): String {
        require(password.length >= 6) { "Password must contain at least 6 characters" }
        val salt = generateSalt()
        return "${Base64Codec.encode(salt)}$${Base64Codec.encode(deriveKey(password, salt))}"
    }

    /** سجل تالف أو ناقص يُرفض بأمان ولا يُسقط شاشة القفل. */
    fun verifyPassword(password: String, storedHash: String?): Boolean {
        if (storedHash == null || password.isEmpty()) return false
        return try {
            val parts = storedHash.split('$')
            if (parts.size != 2) return false
            val salt = Base64Codec.decode(parts[0])
            val expected = Base64Codec.decode(parts[1])
            if (salt.size != SALT_LENGTH || expected.size != KEY_LENGTH / 8) return false
            val actual = deriveKey(password, salt)
            MessageDigest.isEqual(expected, actual)
        } catch (_: IllegalArgumentException) {
            false
        }
    }
}
