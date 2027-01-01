#!/usr/bin/env bash
# FAMILY RESCUE AI — نشر التطبيق كتطبيق مميز على محاكي قابل للتعديل
set -euo pipefail

AVD="FamilyRescueApi34"
APK="app/build/outputs/apk/debug/app-debug.apk"
PKG="com.familyrescue"

# 1) صورة google_apis (تقبل adb root) — صورة google_apis_playstore لا تقبلها
sdkmanager "system-images;android-34;google_apis;x86_64"
avdmanager create avd -n "$AVD" -k "system-images;android-34;google_apis;x86_64" -d pixel_6

# 2) الإقلاع بقسم نظام قابل للكتابة
emulator -avd "$AVD" -writable-system -no-snapshot-save -gpu swiftshader_indirect &
adb wait-for-device
until [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = "1" ]; do sleep 1; done

adb root
adb disable-verity
adb reboot
adb wait-for-device
adb root
adb remount

# 3) التوقيع بمفتاح اختبار المنصة ثم الإيداع في قسم النظام
keytool -importkeystore -srckeystore platform.pk8 -srcstoretype PKCS12 \
        -srckeystorepass android -destkeystore platform.keystore \
        -deststorepass android -destkeypass android
apksigner sign --ks platform.keystore --ks-pass pass:android "$APK"

adb shell mkdir -p /system_ext/priv-app/FamilyRescueAI
adb push "$APK" /system_ext/priv-app/FamilyRescueAI/FamilyRescueAI.apk
adb shell chmod 644 /system_ext/priv-app/FamilyRescueAI/FamilyRescueAI.apk

# 4) ملف السماح — على نفس القسم، وإلا أُسقطت كل المزايا المميزة
adb push privapp-permissions-com.familyrescue.xml /system_ext/etc/permissions/
adb push default-permissions/com.familyrescue.xml /system_ext/etc/default-permissions/

adb reboot
adb wait-for-device

# 5) التحقق — لا يُعلَن نجاح قبل أن تظهر هذه السطور
adb shell dumpsys package $PKG | grep -E "flags=|privateFlags="
adb shell dumpsys package $PKG | grep "MANAGE_NETWORK_POLICY"
adb shell getprop persist.sys.familyrescue.enabled

# 6) خطوة مستقلة: Device Owner على جهاز نظيف بلا حسابات
adb shell dpm set-device-owner $PKG/.admin.FamilyRescueDeviceAdminReceiver
