package com.familyrescue.evidence

import android.content.Context
import com.familyrescue.security.SecurityManager
import java.io.File
import java.security.SecureRandom

/** تخزين ملفات الأدلة مشفرة داخل مساحة التطبيق مع سلسلة تكشف الحذف والتبديل. */
class EvidenceVault(private val context: Context) {
    fun store(incidentId: String, plaintext: ByteArray): SealedEvidence {
        require(plaintext.size <= 25 * 1024 * 1024) { "Evidence chunk too large" }
        val prefs = SecurityManager.getEncryptedPreferences(context)
        val previous = prefs.getString("evidence_previous", EvidenceChain.GENESIS) ?: EvidenceChain.GENESIS
        val iv = ByteArray(12).also { SecureRandom().nextBytes(it) }
        val record = EvidenceChain.seal(
            incidentId, System.currentTimeMillis(), plaintext, iv,
            SecurityManager.getEvidenceKey(context), previous,
        )
        val directory = File(context.filesDir, "evidence").apply { mkdirs() }
        val file = File(directory, "${record.chainHash}.enc")
        file.outputStream().use { output ->
            output.write(record.iv)
            output.write(record.ciphertext)
            output.flush()
            output.fd.sync()
        }
        check(prefs.edit().putString("evidence_previous", record.chainHash)
            .putString("evidence_file_${record.chainHash}", file.name).commit()) { "Evidence index not persisted" }
        return record
    }

    fun fileFor(record: SealedEvidence): File =
        File(File(context.filesDir, "evidence"), "${record.chainHash}.enc")
}
