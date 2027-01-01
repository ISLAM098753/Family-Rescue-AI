package com.familyrescue.evidence

import org.junit.Assert.*
import org.junit.Test

class EvidenceChainTest {
    private val key = ByteArray(32) { (it * 3 + 1).toByte() }
    private fun seal(index: Int, previous: String = EvidenceChain.GENESIS) = EvidenceChain.seal(
        "incident-1", 1000L + index, "evidence-$index".toByteArray(),
        ByteArray(12) { (it + index).toByte() }, key, previous,
    )

    @Test fun `sealed evidence opens and verifies plaintext`() {
        val record = seal(1)
        assertTrue(EvidenceChain.openAndVerify(record, key, "evidence-1".toByteArray()))
        assertFalse(record.ciphertext.contentEquals("evidence-1".toByteArray()))
    }

    @Test fun `ciphertext tampering fails authentication`() {
        val record = seal(1)
        val tamperedBytes = record.ciphertext.clone().also { it[0] = (it[0].toInt() xor 1).toByte() }
        assertFalse(EvidenceChain.openAndVerify(record.copy(ciphertext = tamperedBytes), key))
    }

    @Test fun `metadata tampering breaks the chain`() {
        val record = seal(1)
        assertFalse(EvidenceChain.openAndVerify(record.copy(timestampMs = 9999), key))
        assertFalse(EvidenceChain.openAndVerify(record.copy(incidentId = "other"), key))
    }

    @Test fun `wrong key cannot decrypt`() = assertFalse(EvidenceChain.openAndVerify(seal(1), ByteArray(32)))

    @Test fun `ordered evidence chain verifies`() {
        val first = seal(1)
        val second = seal(2, first.chainHash)
        assertTrue(EvidenceChain.verifyChain(listOf(first, second), key))
    }

    @Test fun `deleted or reordered link is detected`() {
        val first = seal(1)
        val second = seal(2, first.chainHash)
        assertFalse(EvidenceChain.verifyChain(listOf(second), key))
        assertFalse(EvidenceChain.verifyChain(listOf(second, first), key))
    }
}
