package com.familyrescue.data.dao

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.migration.Migration
import androidx.sqlite.db.SupportSQLiteDatabase
import com.familyrescue.data.entity.*
import com.familyrescue.security.SecurityManager
import net.zetetic.database.sqlcipher.SupportOpenHelperFactory

@Database(
    entities = [FamilyMember::class, EmergencyEvent::class, SyncRecord::class],
    version = 2,
    exportSchema = true,
)
abstract class AppDatabase : RoomDatabase() {
    abstract fun familyMemberDao(): FamilyMemberDao
    abstract fun emergencyEventDao(): EmergencyEventDao
    abstract fun syncRecordDao(): SyncRecordDao

    companion object {
        @Volatile private var instance: AppDatabase? = null

        private val MIGRATION_1_2 = object : Migration(1, 2) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL("ALTER TABLE sync_records ADD COLUMN transport TEXT NOT NULL DEFAULT 'local'")
                db.execSQL("ALTER TABLE sync_records ADD COLUMN messageId TEXT NOT NULL DEFAULT ''")
                db.execSQL("ALTER TABLE sync_records ADD COLUMN nonce TEXT NOT NULL DEFAULT ''")
                db.execSQL("ALTER TABLE sync_records ADD COLUMN signature TEXT NOT NULL DEFAULT ''")
                db.execSQL("ALTER TABLE sync_records ADD COLUMN attempts INTEGER NOT NULL DEFAULT 0")
                db.execSQL("ALTER TABLE sync_records ADD COLUMN nextAttemptAt INTEGER NOT NULL DEFAULT 0")
                db.execSQL("ALTER TABLE sync_records ADD COLUMN lastError TEXT")
            }
        }

        fun getDatabase(context: Context): AppDatabase = instance ?: synchronized(this) {
            instance ?: Room.databaseBuilder(context.applicationContext, AppDatabase::class.java, "family_rescue_db")
                .openHelperFactory(SupportOpenHelperFactory(SecurityManager.getDatabasePassphrase(context)))
                .addMigrations(MIGRATION_1_2)
                .build().also { instance = it }
        }
    }
}
