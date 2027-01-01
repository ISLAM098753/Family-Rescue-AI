package com.familyrescue.evidence

import java.security.MessageDigest
import javax.crypto.Cipher
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

/** كتلة أدلة AES-256-GCM مرتبطة بسابقها عبر SHA-256. */
data class SealedEvidence(
    val incidentId: String,
    val timestampMs: Long,
    val iv: ByteArray,
    val ciphertext: ByteArray,
    val plaintextSha256: String,
    val previousHash: String,
    val chainHash: String,
)

object EvidenceChain {
    val GENESIS: String = "0".repeat(64)

    fun sha256(bytes: ByteArray): String =
        MessageDigest.getInstance("SHA-256").digest(bytes).joinToString("") { "%02x".format(it) }

    fun seal(
        incidentId: String,
        timestampMs: Long,
        plaintext: ByteArray,
        iv: ByteArray,
        key: ByteArray,
        previousHash: String = GENESIS,
    ): SealedEvidence {
        require(iv.size == 12) { "GCM IV must be 12 bytes" }
        require(key.size == 32) { "AES-256 key required" }
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, SecretKeySpec(key, "AES"), GCMParameterSpec(128, iv))
        cipher.updateAAD("$incidentId|$timestampMs|$previousHash".toByteArray())
        val ciphertext = cipher.doFinal(plaintext)
        val plainHash = sha256(plaintext)
        val chainHash = sha256(
            "$previousHash|$incidentId|$timestampMs|$plainHash|${sha256(ciphertext)}".toByteArray(),
        )
        return SealedEvidence(incidentId, timestampMs, iv, ciphertext, plainHash, previousHash, chainHash)
    }

    fun openAndVerify(record: SealedEvidence, key: ByteArray, expectedPlaintext: ByteArray? = null): Boolean {
        val computedChain = sha256(
            "${record.previousHash}|${record.incidentId}|${record.timestampMs}|${record.plaintextSha256}|${sha256(record.ciphertext)}".toByteArray(),
        )
        if (computedChain != record.chainHash) return false
        return try {
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.DECRYPT_MODE, SecretKeySpec(key, "AES"), GCMParameterSpec(128, record.iv))
            cipher.updateAAD("${record.incidentId}|${record.timestampMs}|${record.previousHash}".toByteArray())
            val plaintext = cipher.doFinal(record.ciphertext)
            sha256(plaintext) == record.plaintextSha256 &&
                (expectedPlaintext == null || MessageDigest.isEqual(plaintext, expectedPlaintext))
        } catch (_: Exception) {
            false
        }
    }

    fun verifyChain(records: List<SealedEvidence>, key: ByteArray): Boolean {
        var previous = GENESIS
        for (record in records) {
            if (record.previousHash != previous || !openAndVerify(record, key)) return false
            previous = record.chainHash
        }
        return true
    }
}
