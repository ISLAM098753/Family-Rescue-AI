package com.familyrescue.data.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.Query
import com.familyrescue.data.entity.SyncRecord

@Dao
interface SyncRecordDao {
    @Insert
    suspend fun insert(record: SyncRecord): Long

    @Query("SELECT * FROM sync_records WHERE status = 'pending' ORDER BY createdAt ASC")
    suspend fun getPending(): List<SyncRecord>

    @Query("UPDATE sync_records SET status = :status, syncedAt = :syncedAt WHERE id = :id")
    suspend fun updateStatus(id: Int, status: String, syncedAt: Long)
}
