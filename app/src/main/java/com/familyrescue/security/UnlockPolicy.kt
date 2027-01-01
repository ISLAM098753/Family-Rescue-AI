package com.familyrescue.security

enum class UnlockKind { NORMAL, DURESS, REJECTED, LOCKED }

/** قرار واحد لا يكشف وجود مفتاح ثانٍ في الاستجابة. */
object UnlockPolicy {
    fun decide(input: String, normalHash: String?, duressHash: String?): UnlockKind = when {
        PasswordHashing.verifyPassword(input, duressHash) -> UnlockKind.DURESS
        PasswordHashing.verifyPassword(input, normalHash) -> UnlockKind.NORMAL
        else -> UnlockKind.REJECTED
    }
}

/** حماية التخمين. لا تُستخدم لاتخاذ قرار مسح أو أي إجراء غير قابل للعكس. */
class AttemptGate(
    private val maxAttempts: Int = 5,
    private val lockDurationMs: Long = 30_000,
) {
    private var failures = 0
    private var lockedUntil = 0L

    fun remaining(nowMs: Long): Long = (lockedUntil - nowMs).coerceAtLeast(0)

    fun beforeAttempt(nowMs: Long): UnlockKind? =
        if (remaining(nowMs) > 0) UnlockKind.LOCKED else null

    fun onResult(kind: UnlockKind, nowMs: Long) {
        if (kind == UnlockKind.NORMAL || kind == UnlockKind.DURESS) {
            failures = 0
            lockedUntil = 0
        } else if (kind == UnlockKind.REJECTED) {
            failures++
            if (failures >= maxAttempts) {
                lockedUntil = nowMs + lockDurationMs
                failures = 0
            }
        }
    }
}
