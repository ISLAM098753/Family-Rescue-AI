# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in C:\Users\FBI\Documents\My Workspace\Family Rescue AI\build.gradle.kts
# You can edit this file to enable/disable specific optimizations.

-keep class com.familyrescue.** { *; }
-dontwarn androidx.security.crypto.**
-keep,includedescriptorclasses class net.zetetic.database.sqlcipher.** { *; }
-dontwarn net.zetetic.database.sqlcipher.**
