@file:OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)
package com.familyrescue.ui.screen

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import android.content.pm.PackageManager
import android.Manifest
import android.os.Build
import com.familyrescue.emergency.EmergencyManager
import com.familyrescue.location.LastLocationStore
import com.familyrescue.security.SecurityManager
import com.familyrescue.ui.NavigationController
import com.familyrescue.audio.AudioRecorderManager
import kotlinx.coroutines.launch
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File

@Composable
fun EmergencyScreen(navController: NavigationController) {
    val context = LocalContext.current
    var active by remember { mutableStateOf(SecurityManager.getEncryptedPreferences(context).getBoolean("emergency_active", false)) }
    var incidentId by remember { mutableStateOf<String?>(null) }
    val lastLocation = remember(active) { LastLocationStore.read(context) }
    var locationGranted by remember { mutableStateOf(
        ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
            ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
    ) }
    val permissionLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { grants ->
        locationGranted = grants[Manifest.permission.ACCESS_FINE_LOCATION] == true || grants[Manifest.permission.ACCESS_COARSE_LOCATION] == true
    }
    var recording by remember { mutableStateOf(AudioRecorderManager.isRecording()) }
    var evidenceMessage by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()
    val audioPermission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        evidenceMessage = if (granted) "اضغط بدء التسجيل للتأكيد" else "رُفض الميكروفون؛ لم يبدأ أي تسجيل"
    }
    Scaffold(topBar = {
        TopAppBar(title = { Text("الاستغاثة") })
    }) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).padding(24.dp), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
            Text(if (active) "المتابعة نشطة" else "اضغط مرة واحدة عند الخطر", style = MaterialTheme.typography.headlineSmall)
            Text(
                when {
                    lastLocation == null -> "لا يوجد موقع موثوق بعد؛ ستُرسل الاستغاثة بلا إحداثيات بدل اختلاقها."
                    else -> "آخر موقع: ${lastLocation.latitude}, ${lastLocation.longitude}\nهامش الخطأ ${lastLocation.accuracyMeters.toInt()} م — ${lastLocation.source}"
                },
                modifier = Modifier.padding(vertical = 16.dp),
            )
            incidentId?.let { Text("أُنشئت الاستغاثة محلياً. انتظر حالة الإرسال أو تأكيد الاستلام.", color = MaterialTheme.colorScheme.primary) }
            if (!locationGranted) OutlinedButton(onClick = {
                val permissions = mutableListOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION)
                if (Build.VERSION.SDK_INT >= 33) permissions += Manifest.permission.POST_NOTIFICATIONS
                permissionLauncher.launch(permissions.toTypedArray())
            }, modifier = Modifier.fillMaxWidth()) { Text("السماح بالموقع لإرسال إحداثيات موثوقة") }
            Button(
                onClick = {
                    incidentId = EmergencyManager.triggerEmergency(context, "sos_button", "طلب يدوي من شاشة الطوارئ")
                    active = true
                },
                modifier = Modifier.fillMaxWidth().height(64.dp).padding(top = 16.dp),
                colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.error),
            ) { Text("إرسال استغاثة الآن", style = MaterialTheme.typography.titleMedium) }
            if (active) OutlinedButton(onClick = {
                val incident = SecurityManager.getEncryptedPreferences(context).getString("current_incident_id", null)
                if (recording) {
                    if (incident == null) { evidenceMessage = "لا يوجد حادث لربط الدليل"; return@OutlinedButton }
                    scope.launch {
                        val sealed = withContext(Dispatchers.IO) { AudioRecorderManager.stopRecordingEncrypted(context, incident) }
                        recording = false
                        evidenceMessage = if (sealed != null) "شُفّر الدليل وأضيف لسلسلة السلامة" else "فشل إنشاء الدليل المشفر"
                    }
                } else {
                    if (ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                        audioPermission.launch(Manifest.permission.RECORD_AUDIO)
                        return@OutlinedButton
                    }
                    val started = AudioRecorderManager.startRecording(File(context.cacheDir, "rescue-evidence-temp.m4a"))
                    recording = started
                    evidenceMessage = if (started) "التسجيل ظاهر وبدأ بموافقتك" else "تعذر بدء التسجيل"
                }
            }, modifier = Modifier.fillMaxWidth()) { Text(if (recording) "إيقاف التسجيل وتشفيره" else "بدء تسجيل دليل صوتي اختياري") }
            evidenceMessage?.let { Text(it, style = MaterialTheme.typography.bodySmall) }
            if (active) OutlinedButton(
                onClick = { EmergencyManager.cancelEmergency(context); active = false },
                modifier = Modifier.fillMaxWidth().padding(top = 12.dp),
            ) { Text("إيقاف المتابعة مع الاحتفاظ بالسجل") }
            TextButton(onClick = { navController.popBackStack() }) { Text("رجوع") }
        }
    }
}
