package com.familyrescue.data.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.Query
import com.familyrescue.data.entity.SyncRecord

@Dao
interface SyncRecordDao {
    @Insert suspend fun insert(record: SyncRecord): Long

    @Query("SELECT * FROM sync_records WHERE status IN ('pending','failed') AND nextAttemptAt <= :now ORDER BY createdAt ASC")
    suspend fun getDue(now: Long): List<SyncRecord>

    @Query("SELECT * FROM sync_records WHERE id = :id")
    suspend fun getById(id: Int): SyncRecord?

    @Query("SELECT * FROM sync_records ORDER BY createdAt DESC LIMIT 50")
    suspend fun recent(): List<SyncRecord>

    @Query("UPDATE sync_records SET status = :status, syncedAt = :statusAt, attempts = :attempts, nextAttemptAt = :nextAttemptAt, lastError = :lastError WHERE id = :id")
    suspend fun updateDelivery(id: Int, status: String, statusAt: Long, attempts: Int, nextAttemptAt: Long, lastError: String?)

    @Query("SELECT * FROM family_members WHERE isTrusted = 1 AND phoneNumber IS NOT NULL")
    suspend fun trustedSmsRecipients(): List<com.familyrescue.data.entity.FamilyMember>
}
