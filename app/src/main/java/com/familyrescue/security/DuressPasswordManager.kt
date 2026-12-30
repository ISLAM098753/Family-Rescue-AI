package com.familyrescue.security

import android.content.Context

object DuressPasswordManager {

    private const val DURESS_MODE_KEY = "duress_mode_active"

    fun isDuressPassword(context: Context, inputPassword: String): Boolean {
        val storedDuress = SecurityManager.getStoredPassword(
            context,
            SecurityManager.PASSWORD_TYPE_DURESS
        )
        return storedDuress != null && PasswordHashing.verifyPassword(inputPassword, storedDuress)
    }

    fun isNormalPassword(context: Context, inputPassword: String): Boolean {
        val storedNormal = SecurityManager.getStoredPassword(
            context,
            SecurityManager.PASSWORD_TYPE_NORMAL
        )
        return storedNormal != null && PasswordHashing.verifyPassword(inputPassword, storedNormal)
    }

    fun activateDuressMode(context: Context) {
        val prefs = SecurityManager.getEncryptedPreferences(context)
        prefs.edit().putBoolean(DURESS_MODE_KEY, true).apply()
    }

    fun deactivateDuressMode(context: Context) {
        val prefs = SecurityManager.getEncryptedPreferences(context)
        prefs.edit().putBoolean(DURESS_MODE_KEY, false).apply()
    }

    fun isDuressModeActive(context: Context): Boolean {
        val prefs = SecurityManager.getEncryptedPreferences(context)
        return prefs.getBoolean(DURESS_MODE_KEY, false)
    }
}
