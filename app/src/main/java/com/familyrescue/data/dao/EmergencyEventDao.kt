package com.familyrescue.data.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.Query
import com.familyrescue.data.entity.EmergencyEvent
import kotlinx.coroutines.flow.Flow

@Dao
interface EmergencyEventDao {
    @Insert
    suspend fun insert(event: EmergencyEvent): Long

    @Query("SELECT * FROM emergency_events ORDER BY timestamp DESC")
    fun observeRecent(): Flow<List<EmergencyEvent>>

    @Query("UPDATE emergency_events SET acknowledged = :acknowledged WHERE id = :id")
    suspend fun setAcknowledged(id: Int, acknowledged: Boolean)
}
