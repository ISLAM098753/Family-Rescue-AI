package com.familyrescue.data.dao

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import com.familyrescue.data.entity.EmergencyEvent
import com.familyrescue.data.entity.FamilyMember
import com.familyrescue.data.entity.SyncRecord
import com.familyrescue.security.SecurityManager
import net.zetetic.database.sqlcipher.SupportOpenHelperFactory

@Database(
    entities = [FamilyMember::class, EmergencyEvent::class, SyncRecord::class],
    version = 1,
    exportSchema = false
)
abstract class AppDatabase : RoomDatabase() {
    abstract fun familyMemberDao(): FamilyMemberDao
    abstract fun emergencyEventDao(): EmergencyEventDao
    abstract fun syncRecordDao(): SyncRecordDao

    companion object {
        @Volatile
        private var instance: AppDatabase? = null

        fun getDatabase(context: Context): AppDatabase {
            return instance ?: synchronized(this) {
                instance ?: Room.databaseBuilder(
                    context.applicationContext,
                    AppDatabase::class.java,
                    "family_rescue_db"
                )
                    .openHelperFactory(
                        SupportOpenHelperFactory(SecurityManager.getDatabasePassphrase(context))
                    )
                    // لا نستخدم fallbackToDestructiveMigration لأن فقدان سجل طوارئ غير مقبول.
                    .build()
                    .also { instance = it }
            }
        }
    }
}
