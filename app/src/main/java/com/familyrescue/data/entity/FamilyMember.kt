package com.familyrescue.data.entity

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "family_members")
data class FamilyMember(
    @PrimaryKey val deviceId: String,
    val name: String,
    val phoneNumber: String?,
    val trustLevel: Int = 1, // 1 = متوسط (يحتاج موافقة), 2 = عالٍ (مصرح مسبقاً)
    val isTrusted: Boolean = false,
    val lastSeen: Long = 0,
    val locationShared: Boolean = false,
    val createdAt: Long = System.currentTimeMillis()
)
