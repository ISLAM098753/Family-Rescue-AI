package com.familyrescue.data.entity

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "sync_records")
data class SyncRecord(
    @PrimaryKey(autoGenerate = true) val id: Int = 0,
    val recordType: String,
    val deviceId: String,
    val payload: String,
    val status: String = "pending", // pending, sending, sent, acknowledged, failed, expired
    val createdAt: Long = System.currentTimeMillis(),
    val syncedAt: Long = 0,
    val transport: String = "local",
    val messageId: String = "",
    val nonce: String = "",
    val signature: String = "",
    val attempts: Int = 0,
    val nextAttemptAt: Long = 0,
    val lastError: String? = null,
)
