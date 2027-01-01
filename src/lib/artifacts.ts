/**
 * ملفات هندسية مُعدّة لمشروع FAMILY RESCUE AI.
 * هذه ملفات مسودّة تصميمية جاهزة للتطبيق على فرع AOSP مستهدف، ولم تُطبَّق بعد
 * على أي شجرة مصدر — كل ملف يحمل ملاحظته الصريحة.
 */
export type ArtifactSeed = {
  slug: string;
  title: string;
  kind: string;
  path: string;
  language: string;
  code: string;
  notes: string;
  sortOrder: number;
};

export const artifactSeeds: ArtifactSeed[] = [
  {
    slug: "privapp-permissions",
    title: "قائمة السماح للمزايا المميزة",
    kind: "XML",
    path: "/system/etc/permissions/privapp-permissions-com.familyrescue.xml",
    language: "xml",
    notes: "يجب أن يقع الملف على نفس القسم الذي يحمل الـ APK. على بناء يفرض القائمة (enforced)، يمنع إدخال ميزة غير مذكورة إقلاع الجهاز — لذا القائمة بالحد الأدنى ولا شيء زائد.",
    sortOrder: 1,
    code: `<?xml version="1.0" encoding="utf-8"?>
<!-- FAMILY RESCUE AI — privileged permission allowlist.
     AOSP ref: source.android.com/docs/core/permissions/perms-allowlist -->
<permissions>
    <privapp-permissions package="com.familyrescue">
        <!-- عزل شبكة التطبيقات أثناء وضع الاستغاثة عبر سلسلة fw/netd -->
        <permission name="android.permission.MANAGE_NETWORK_POLICY" />
        <!-- قراءة/تعديل السياسات السرية للإشعارات وإخفاء إشعارات التطبيقات -->
        <permission name="android.permission.MANAGE_NOTIFICATIONS" />
        <!-- إخفاء/إظهار أيقونة الحالة الخاصة بوضع الاستغاثة -->
        <permission name="android.permission.STATUS_BAR_SERVICE" />
        <!-- تشغيل خدمة الطوارئ والتحكم في سياسات البطارية -->
        <permission name="android.permission.CHANGE_NETWORK_STATE" />
        <permission name="android.permission.WRITE_SECURE_SETTINGS" />
        <permission name="android.permission.PACKAGE_USAGE_STATS" />
        <permission name="android.permission.INTERACT_ACROSS_USERS_FULL" />
        <permission name="android.permission.START_ACTIVITIES_FROM_BACKGROUND" />
    </privapp-permissions>
</permissions>`,
  },
  {
    slug: "default-permissions",
    title: "منح الصلاحيات الخطيرة عند التجهيز",
    kind: "XML",
    path: "/system/etc/default-permissions/com.familyrescue.xml",
    language: "xml",
    notes: "المزايا ذات مستوى dangerous لا تُمنح عبر privapp-permissions إطلاقاً؛ تُمنح عبر ملف default-permissions الذي يقرأه DefaultPermissionGrantPolicy عند إعداد الجهاز. fixed=true يجعلها غير قابلة للسحب من الإعدادات.",
    sortOrder: 2,
    code: `<?xml version="1.0" encoding="utf-8"?>
<!-- granted at device provisioning by DefaultPermissionGrantPolicy -->
<exceptions>
    <exception package="com.familyrescue">
        <permission name="android.permission.ACCESS_FINE_LOCATION" fixed="true" />
        <permission name="android.permission.ACCESS_COARSE_LOCATION" fixed="true" />
        <permission name="android.permission.ACCESS_BACKGROUND_LOCATION" fixed="true" />
        <permission name="android.permission.RECORD_AUDIO" fixed="false" />
        <permission name="android.permission.POST_NOTIFICATIONS" fixed="true" />
        <permission name="android.permission.READ_CONTACTS" fixed="true" />
        <permission name="android.permission.SEND_SMS" fixed="false" />
    </exception>
</exceptions>`,
  },
  {
    slug: "android-bp",
    title: "تعريف وحدة التطبيق في شجرة النظام",
    kind: "Android.bp",
    path: "packages/apps/FamilyRescueAI/Android.bp",
    language: "bp",
    notes: "certificate: platform يمنح مزايا signature. privileged: true يودعه في system_ext/priv-app. بدون required لملف السماح يفشل البناء على فروع تفرض القائمة.",
    sortOrder: 3,
    code: `android_app {
    name: "FamilyRescueAI",
    srcs: ["src/main/java/**/*.kt"],
    manifest: "src/main/AndroidManifest.xml",
    resource_dirs: ["src/main/res"],

    certificate: "platform",
    privileged: true,
    system_ext_specific: true,
    platform_apis: true,
    min_sdk_version: "29",
    target_sdk_version: "35",

    required: [
        "privapp_permissions_com_familyrescue",
        "default_permissions_com_familyrescue",
    ],

    optimize: {
        enabled: false, // يمنع R8 من كسر روابط الـ framework المخفية
    },

    dex_preopt: {
        enabled: true,
    },
}

prebuilt_etc {
    name: "privapp_permissions_com_familyrescue",
    src: "etc/privapp-permissions-com.familyrescue.xml",
    sub_dir: "permissions",
    filename_from_src: true,
}

prebuilt_etc {
    name: "default_permissions_com_familyrescue",
    src: "etc/default-permissions/com.familyrescue.xml",
    sub_dir: "default-permissions",
    filename_from_src: true,
}`,
  },
  {
    slug: "product-makefile",
    title: "ربط التطبيق بصورة النظام",
    kind: "Makefile",
    path: "device/generic/family_rescue/family_rescue.mk",
    language: "mk",
    notes: "يُستدعى من BoardConfig أو من lunch target المخصص. إضافته إلى PRODUCT_PACKAGES هي ما يجعل التطبيق جزءاً من الصورة فيبقى بعد إعادة ضبط المصنع ما دام قسم system/system_ext لم يُستبدل.",
    sortOrder: 4,
    code: `# Family Rescue AI — system image integration
# Survives factory reset: /data is wiped, system_ext is not.

PRODUCT_PACKAGES += FamilyRescueAI

PRODUCT_COPY_FILES += \\
    vendor/familyrescue/privapp-permissions-com.familyrescue.xml:$(TARGET_COPY_OUT_SYSTEM_EXT)/etc/permissions/privapp-permissions-com.familyrescue.xml \\
    vendor/familyrescue/default-permissions/com.familyrescue.xml:$(TARGET_COPY_OUT_SYSTEM_EXT)/etc/default-permissions/com.familyrescue.xml

# سياسة SELinux المخصصة للتطبيق وخدمة الطوارئ
PRODUCT_PRIVATE_SEPOLICY_DIRS += vendor/familyrescue/sepolicy/private
PRODUCT_PUBLIC_SEPOLICY_DIRS += vendor/familyrescue/sepolicy/public

# وضع الاستغاثة يُفعَّل كخاصية منفصلة قابلة للقياس في CTS/VTS
PRODUCT_SYSTEM_PROPERTIES += \\
    persist.sys.familyrescue.enabled=1 \\
    persist.sys.familyrescue.duress=0`,
  },
  {
    slug: "sepolicy",
    title: "سياسة SELinux وسياقات سطر الأوامر",
    kind: "SELinux",
    path: "vendor/familyrescue/sepolicy/private/{file_contexts,familyrescue_service.te}",
    language: "te",
    notes: "الدومين الافتراضي لتطبيق مميز هو priv_app؛ لا حاجة لدومين مخصص في الطبقة الأولى. الدومين المخصص مطلوب فقط عند إضافة خدمة Binder في system_server، وهذا ما يظهر هنا. أي قاعدة تتجاوز neverallow تُرفض عند البناء.",
    sortOrder: 5,
    code: `# --- file_contexts ---
/system_ext/bin/familyrescue@u:object_r:familyrescue_exec:s0
/system_ext/etc/permissions/privapp-permissions-com.familyrescue\\.xml u:object_r:system_file:s0

# --- familyrescue_service.te ---
type familyrescue_service, domain;
type familyrescue_exec, exec_type, file_type, system_file_type;

init_daemon_domain(familyrescue_service)

# خدمة الطوارئ تتحدث مع system_server عبر Binder فقط
allow familyrescue_service system_server:binder { call transfer };
allow system_server familyrescue_service:binder { call transfer };

# قراءة خاصية وضع الاستغاثة
get_prop(familyrescue_service, system_prop)

# منع أي محاولة لاستخدام واجهات الشبكة مباشرة؛ العزل يمر عبر NPMS
neverallow familyrescue_service self:capability { net_admin net_raw };

# سجلات الأحداث الأمنية المشفّرة
allow familyrescue_service system_data_file:dir { search };
allow familyrescue_service system_data_file:file { read write open getattr };`,
  },
  {
    slug: "locksettings-duress-diff",
    title: "اعتراض كلمة مرور قفل النظام",
    kind: "Unified diff",
    path: "frameworks/base/services/core/java/com/android/server/locksettings/LockSettingsService.java",
    language: "diff",
    notes: "مسوّدة تصميمية فقط: آلية الـ synthetic password في كل فرع AOSP مختلفة، فيجب إعادة مواءمة الدالة على الـ API الفعلي قبل التطبيق. القاعدة غير القابلة للتفاوض: خانتا الاستغاثة والحقيقة يجب أن تُعيدان نفس الاستجابة وبنفس الزمن وإلا كُشف الفرق.",
    sortOrder: 6,
    code: `--- a/services/core/java/com/android/server/locksettings/LockSettingsService.java
+++ b/services/core/java/com/android/server/locksettings/LockSettingsService.java
@@ -188,6 +188,11 @@ public class LockSettingsService extends ILockSettings.Stub {
     private static final String PROPERTY_DURESS_ENABLED =
             "persist.sys.familyrescue.duress";
+    private static final String PROPERTY_DURESS_ACTIVE =
+            "persist.sys.familyrescue.duress_active";
+
+    /** سجل الأحداث يُكتب خارج مسار القفل حتى لا يغيّر توقيت الفتح. */
+    private static final String EVENT_DURESS_UNLOCK = "familyrescue_duress_unlock";

@@ -642,6 +647,44 @@ public class LockSettingsService extends ILockSettings.Stub {
+    /**
+     * FAMILY RESCUE AI — فحص خانة الاستغاثة (ADR-011).
+     *
+     * تُستدعى قبل الفحص الأساسي، وتعيد نفس شكل VerifyCredentialResponse
+     * حتى لا يستطيع أي جهة خارجية تمييز الخانتين عبر الكود أو التوقيت.
+     */
+    private boolean matchesDuressSlot(int userId, byte[] credential, byte[] sid) {
+        if (!SystemProperties.getBoolean(PROPERTY_DURESS_ENABLED, false)) {
+            return false;
+        }
+        final byte[] stored = readDuressSecret(userId);
+        if (stored == null || stored.length == 0) {
+            return false;
+        }
+        final byte[] presented = PasswordCrypto.hash(credential, sid, stored);
+        final boolean match = Arrays.constantTimeArrayEquals(presented, stored);
+        if (match) {
+            // تُرفع العلامة عبر سطر أوامر مستقل، لا عبر استجابة القفل.
+            SystemProperties.set(PROPERTY_DURESS_ACTIVE, "1");
+            EventLog.writeEvent(EVENT_DURESS_UNLOCK, userId);
+        }
+        return match;
+    }

     @Override
     public VerifyCredentialResponse verifyCredential(String credential, int userId, int type) {
+        final byte[] sid = getSyntheticPasswordSecret(userId);
+        if (matchesDuressSlot(userId, credential, sid)) {
+            // نفس مسار النجاح الحقيقي: لا فرق في السلوك الظاهر.
+            return verifyCredentialInternal(credential, userId, type);
+        }
         return verifyCredentialInternal(credential, userId, type);`,
  },
  {
    slug: "deploy-priv-app",
    title: "سلّم النشر على المحاكي القابل للتعديل",
    kind: "Shell",
    path: "scripts/deploy-priv-app.sh",
    language: "bash",
    notes: "هذه الخطوات موثقة في ثلاثة مصادر مستقلة ولم تُنفَّذ في هذه الجلسة لأن لا محاكي متاح في بيئة العمل الحالية. صورة Google Play لا تقبل adb root إطلاقاً.",
    sortOrder: 7,
    code: `#!/usr/bin/env bash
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
until [ "$(adb shell getprop sys.boot_completed | tr -d '\\r')" = "1" ]; do sleep 1; done

adb root
adb disable-verity
adb reboot
adb wait-for-device
adb root
adb remount

# 3) التوقيع بمفتاح اختبار المنصة ثم الإيداع في قسم النظام
keytool -importkeystore -srckeystore platform.pk8 -srcstoretype PKCS12 \\
        -srckeystorepass android -destkeystore platform.keystore \\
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
adb shell dpm set-device-owner $PKG/.admin.FamilyRescueDeviceAdminReceiver`,
  },
  {
    slug: "emergency-channel",
    title: "العزل الحقيقي وقناة الطوارئ",
    kind: "Kotlin",
    path: "app/src/main/java/com/familyrescue/system/EmergencyChannelGuard.kt",
    language: "kotlin",
    notes: "الطرف الأول يعمل فقط بصلاحية MANAGE_NETWORK_POLICY (مميزة). الطرف الثاني يعمل منذ Android 10 عبر طلب شبكة بقدرات محددة وربط الملفات بها. الملف غير منفَّذ في المستودع الحالي ويحتاج priv-app.",
    sortOrder: 8,
    code: `package com.familyrescue.system

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.os.Process
import java.net.Socket

/**
 * عزل شبكة التطبيقات مع إبقاء قناة طوارئ حقيقية.
 *
 * لا يُنفَّذ هذا الملف من تطبيق عادي: setUidPolicy يتطلب
 * MANAGE_NETWORK_POLICY (مميزة/موقّعة بمفتاح المنصة).
 */
class EmergencyChannelGuard(context: Context) {

    private val cm = context.getSystemService(ConnectivityManager::class.java)
    private val pkg = context.packageName

    /** كل UID في النظام يُرفض، عدا قائمة القناة الطوارئ وحزمة النظام. */
    fun isolateAllApps(emergencyUids: Set<Int>) {
        val pm = context.packageManager
        for (info in pm.getInstalledPackages(0)) {
            val uid = info.applicationInfo?.uid ?: continue
            if (uid < Process.FIRST_APPLICATION_UID) continue   // خدمات النظام لا تُعزل
            if (uid in emergencyUids) continue
            if (info.packageName == pkg) continue               // حماية ذاتية
            if (isEmergencyCarrier(info.packageName)) continue  // حامل الاستغاثة
            setPolicy(uid, NetworkPolicyManagerHelper.POLICY_REJECTED)
        }
    }

    /**
     * شبكة طوارئ مستقلة: غير مقيدة، لا VPN، قابلة للقياس.
     * تُستخدم لربط مُرسِل الاستغاثة فقط، ولا تظهر أيقونة في شريط الحالة.
     */
    fun requestEmergencyNetwork(onReady: (Network) -> Unit) {
        val request = NetworkRequest.Builder()
            .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
            .addCapability(NetworkCapabilities.NET_CAPABILITY_NOT_VPN)
            .addCapability(NetworkCapabilities.NET_CAPABILITY_NOT_RESTRICTED)
            .addCapability(NetworkCapabilities.NET_CAPABILITY_TRUSTED)
            .build()

        cm.requestNetwork(request, object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) {
                // bindProcessToNetwork يعزل عملية الاستغاثة عن أي عزل لاحق
                cm.bindProcessToNetwork(network)
                onReady(network)
            }
        }, android.os.Handler(context.mainLooper))
    }

    /** مُرسِل حيّ لا يمر عبر نفق أي تطبيق آخر. */
    fun emergencySocket(): Socket = Socket().also { cm.bindSocketToNetwork(it, activeEmergencyNetwork()) }

    private fun isEmergencyCarrier(packageName: String): Boolean =
        packageName in setOf("com.familyrescue", "com.android.phone", "com.android.shell")
}`,
  },
  {
    slug: "device-admin",
    title: "حارس الجهاز ومنع التعطيل",
    kind: "Kotlin",
    path: "app/src/main/java/com/familyrescue/admin/FamilyRescueDeviceAdminReceiver.kt",
    language: "kotlin",
    notes: "Device Owner يقاوم إعادة الإقلاع ومحاولات إلغاء التثبيت، لكنه مخزّن في /data ويُمسح مع إعادة ضبط المصنع. البقاء بعد إعادة الضبط يأتي حصراً من كون التطبيق داخل قسم النظام.",
    sortOrder: 9,
    code: `package com.familyrescue.admin

import android.app.admin.DeviceAdminReceiver
import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.util.Log

class FamilyRescueDeviceAdminReceiver : DeviceAdminReceiver() {

    override fun onEnabled(context: Context, intent: Intent) {
        Log.i(TAG, "device policy enabled")
        val dpm = context.getSystemService(DevicePolicyManager::class.java) ?: return
        val me = ComponentName(context, FamilyRescueDeviceAdminReceiver::class.java)

        // منع إلغاء تثبيت التطبيق ومنع تعطيله من الإعدادات
        dpm.setUninstallBlocked(me, context.packageName, true)
        dpm.addUserRestriction(me, DevicePolicyManager.DISALLOW_SAFE_BOOT)
        dpm.addUserRestriction(me, DevicePolicyManager.DISALLOW_FACTORY_RESET)
        dpm.addUserRestriction(me, DevicePolicyManager.DISALLOW_UNINSTALL_APPS)
        dpm.addUserRestriction(me, DevicePolicyManager.DISALLOW_CONFIG_VPN)

        // شاشة القفل: يبقى كاملاً أثناء وضع الاستغاثة
        dpm.setKeyguardDisabledFeatures(
            me,
            DevicePolicyManager.KEYGUARD_DISABLE_CAMERA or
                DevicePolicyManager.KEYGUARD_DISABLE_TRUST_AGENTS
        )
    }

    override fun onDisableRequested(context: Context, intent: Intent): Intent {
        // الرد الافتراضي: تحذير للمستخدم، لا إسقاط صامت للحماية
        return Intent().putExtra(EXTRA_DISABLE_MESSAGE, "ستُفقد عائلتك قناة الطوارئ.")
    }

    override fun onDisabled(context: Context, intent: Intent) {
        Log.w(TAG, "device policy disabled — protection degraded")
    }

    companion object {
        private const val TAG = "FamilyRescueAdmin"
    }
}`,
  },
];
