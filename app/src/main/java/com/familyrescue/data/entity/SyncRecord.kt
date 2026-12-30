package com.familyrescue.data.entity

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "sync_records")
data class SyncRecord(
    @PrimaryKey(autoGenerate = true) val id: Int = 0,
    val recordType: String,
    val deviceId: String,
    val payload: String, // JSON encrypted
    val status: String = "pending", // pending, synced, failed
    val createdAt: Long = System.currentTimeMillis(),
    val syncedAt: Long = 0
)
