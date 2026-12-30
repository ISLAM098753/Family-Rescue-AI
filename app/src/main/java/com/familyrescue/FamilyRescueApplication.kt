package com.familyrescue

import android.app.Application

class FamilyRescueApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        System.loadLibrary("sqlcipher")
    }
}
