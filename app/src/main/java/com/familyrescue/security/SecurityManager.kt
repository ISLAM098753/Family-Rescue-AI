package com.familyrescue.security

import android.content.Context
import android.content.SharedPreferences
import android.util.Base64
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import java.security.SecureRandom

object SecurityManager {

    private const val PREFERENCES_NAME = "family_rescue_secure_prefs"
    private const val DATABASE_KEY = "database_passphrase"

    @Volatile
    private var encryptedPreferences: SharedPreferences? = null

    fun initialize(context: Context): SharedPreferences {
        return encryptedPreferences ?: synchronized(this) {
            encryptedPreferences ?: run {
                val masterKey = MasterKey.Builder(context.applicationContext)
                    .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
                    .build()

                EncryptedSharedPreferences.create(
                    context.applicationContext,
                    PREFERENCES_NAME,
                    masterKey,
                    EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
                    EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
                ).also { encryptedPreferences = it }
            }
        }
    }

    fun getEncryptedPreferences(context: Context): SharedPreferences =
        encryptedPreferences ?: initialize(context)

    fun getDatabasePassphrase(context: Context): ByteArray {
        val prefs = getEncryptedPreferences(context)
        val stored = prefs.getString(DATABASE_KEY, null)
        if (stored != null) {
            return Base64.decode(stored, Base64.NO_WRAP)
        }

        val passphrase = ByteArray(32)
        SecureRandom().nextBytes(passphrase)
        check(
            prefs.edit()
                .putString(DATABASE_KEY, Base64.encodeToString(passphrase, Base64.NO_WRAP))
                .commit()
        ) { "Unable to persist the database key" }
        return passphrase
    }

    fun isFirstRun(context: Context): Boolean =
        getEncryptedPreferences(context).getBoolean("is_first_run", true)

    fun setFirstRunComplete(context: Context) {
        getEncryptedPreferences(context).edit()
            .putBoolean("is_first_run", false)
            .apply()
    }

    fun storePassword(context: Context, passwordType: String, hashedPassword: String) {
        getEncryptedPreferences(context).edit()
            .putString("password_$passwordType", hashedPassword)
            .apply()
    }

    fun getStoredPassword(context: Context, passwordType: String): String? =
        getEncryptedPreferences(context).getString("password_$passwordType", null)

    const val PASSWORD_TYPE_NORMAL = "normal"
    const val PASSWORD_TYPE_DURESS = "duress"
}
