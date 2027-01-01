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

    private fun getOrCreateKey(context: Context, alias: String): ByteArray {
        val prefs = getEncryptedPreferences(context)
        prefs.getString(alias, null)?.let { return Base64.decode(it, Base64.NO_WRAP) }
        val key = ByteArray(32).also { SecureRandom().nextBytes(it) }
        check(prefs.edit().putString(alias, Base64.encodeToString(key, Base64.NO_WRAP)).commit()) {
            "Unable to persist $alias"
        }
        return key
    }

    /** مفتاح مستقل لتوقيع رسائل الأجهزة الموثوقة، لا إعادة استخدام مفتاح قاعدة البيانات. */
    fun getSyncSigningKey(context: Context): ByteArray = getOrCreateKey(context, "sync_signing_key")

    /** مفتاح بيانات الأدلة محفوظ داخل التفضيلات المشفرة بمفتاح AndroidX الرئيسي. */
    fun getEvidenceKey(context: Context): ByteArray = getOrCreateKey(context, "evidence_data_key")

    fun getSyncEndpoint(context: Context): String? =
        getEncryptedPreferences(context).getString("sync_endpoint", null)
            ?.takeIf { it.startsWith("https://") }

    fun setSyncEndpoint(context: Context, endpoint: String?) {
        require(endpoint == null || endpoint.startsWith("https://")) { "HTTPS endpoint required" }
        getEncryptedPreferences(context).edit().putString("sync_endpoint", endpoint).apply()
    }

    const val PASSWORD_TYPE_NORMAL = "normal"
    const val PASSWORD_TYPE_DURESS = "duress"
}
