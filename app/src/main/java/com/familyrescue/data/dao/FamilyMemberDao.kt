package com.familyrescue.data.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.Query
import androidx.room.Update
import com.familyrescue.data.entity.FamilyMember
import kotlinx.coroutines.flow.Flow

@Dao
interface FamilyMemberDao {

    @Insert(onConflict = androidx.room.OnConflictStrategy.REPLACE)
    suspend fun insert(member: FamilyMember)

    @Update
    suspend fun update(member: FamilyMember)

    @Query("DELETE FROM family_members WHERE deviceId = :deviceId")
    suspend fun delete(deviceId: String)

    @Query("SELECT * FROM family_members WHERE deviceId = :deviceId")
    suspend fun getMember(deviceId: String): FamilyMember?

    @Query("SELECT * FROM family_members ORDER BY name")
    fun getAllMembers(): Flow<List<FamilyMember>>
}
