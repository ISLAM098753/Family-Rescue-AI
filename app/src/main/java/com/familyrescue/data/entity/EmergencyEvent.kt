package com.familyrescue.data.entity

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "emergency_events")
data class EmergencyEvent(
    @PrimaryKey(autoGenerate = true) val id: Int = 0,
    val eventType: String, // duress_password, sos_button, location_share
    val deviceId: String,
    val timestamp: Long = System.currentTimeMillis(),
    val latitude: Double = 0.0,
    val longitude: Double = 0.0,
    val acknowledged: Boolean = false,
    val details: String? = null
)
