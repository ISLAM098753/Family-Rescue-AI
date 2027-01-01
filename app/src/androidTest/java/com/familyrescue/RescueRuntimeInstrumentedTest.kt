package com.familyrescue

import android.content.Context
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.familyrescue.data.dao.AppDatabase
import com.familyrescue.data.entity.FamilyMember
import com.familyrescue.evidence.EvidenceChain
import com.familyrescue.evidence.EvidenceVault
import com.familyrescue.location.FixSource
import com.familyrescue.location.LastLocationStore
import com.familyrescue.location.LocationSample
import com.familyrescue.security.*
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class RescueRuntimeInstrumentedTest {
    private val context: Context
        get() = InstrumentationRegistry.getInstrumentation().targetContext

    @Test fun encryptedPreferences_supportBothUnlockDecisions() {
        val normal = PasswordHashing.hashPassword("runtime-normal")
        val duress = PasswordHashing.hashPassword("runtime-duress")
        SecurityManager.storePassword(context, SecurityManager.PASSWORD_TYPE_NORMAL, normal)
        SecurityManager.storePassword(context, SecurityManager.PASSWORD_TYPE_DURESS, duress)
        assertEquals(UnlockKind.NORMAL, UnlockPolicy.decide("runtime-normal",
            SecurityManager.getStoredPassword(context, SecurityManager.PASSWORD_TYPE_NORMAL),
            SecurityManager.getStoredPassword(context, SecurityManager.PASSWORD_TYPE_DURESS)))
        assertEquals(UnlockKind.DURESS, UnlockPolicy.decide("runtime-duress", normal, duress))
        assertEquals(UnlockKind.REJECTED, UnlockPolicy.decide("wrong", normal, duress))
    }

    @Test fun lastLocation_roundTripsAccuracySourceAndTime() {
        val expected = LocationSample(24.7136, 46.6753, 12.5, 123456789L, FixSource.GPS)
        LastLocationStore.save(context, expected)
        assertEquals(expected, LastLocationStore.read(context))
    }

    @Test fun evidenceVault_writesAuthenticatedEncryptedFile() {
        val record = EvidenceVault(context).store("instrumented-incident", "runtime evidence".toByteArray())
        assertTrue(EvidenceVault(context).fileFor(record).isFile)
        assertTrue(EvidenceChain.openAndVerify(record, SecurityManager.getEvidenceKey(context), "runtime evidence".toByteArray()))
        assertFalse(EvidenceChain.openAndVerify(record, ByteArray(32)))
    }

    @Test fun sqlCipherDatabase_persistsTrustedContact() = runBlocking {
        val dao = AppDatabase.getDatabase(context).familyMemberDao()
        val member = FamilyMember("instrumented-contact", "اختبار الجهاز", "+10000000000", trustLevel = 2, isTrusted = true)
        dao.insert(member)
        assertEquals(member, dao.getMember(member.deviceId))
        dao.delete(member.deviceId)
        assertNull(dao.getMember(member.deviceId))
    }
}
