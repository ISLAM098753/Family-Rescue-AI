# Family Rescue AI — system image integration
# Survives factory reset: /data is wiped, system_ext is not.

PRODUCT_PACKAGES += FamilyRescueAI

PRODUCT_COPY_FILES += \
    vendor/familyrescue/privapp-permissions-com.familyrescue.xml:$(TARGET_COPY_OUT_SYSTEM_EXT)/etc/permissions/privapp-permissions-com.familyrescue.xml \
    vendor/familyrescue/default-permissions/com.familyrescue.xml:$(TARGET_COPY_OUT_SYSTEM_EXT)/etc/default-permissions/com.familyrescue.xml

# سياسة SELinux المخصصة للتطبيق وخدمة الطوارئ
PRODUCT_PRIVATE_SEPOLICY_DIRS += vendor/familyrescue/sepolicy/private
PRODUCT_PUBLIC_SEPOLICY_DIRS += vendor/familyrescue/sepolicy/public

# وضع الاستغاثة يُفعَّل كخاصية منفصلة قابلة للقياس في CTS/VTS
PRODUCT_SYSTEM_PROPERTIES += \
    persist.sys.familyrescue.enabled=1 \
    persist.sys.familyrescue.duress=0
