@file:OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)
package com.familyrescue.ui.screen

import android.content.Intent
import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.familyrescue.admin.FamilyRescueDeviceAdminReceiver
import com.familyrescue.security.SecurityManager
import com.familyrescue.ui.NavigationController

@Composable
fun SettingsScreen(navController: NavigationController) {
    val context = LocalContext.current
    var endpoint by remember { mutableStateOf(SecurityManager.getSyncEndpoint(context) ?: "") }
    var message by remember { mutableStateOf<String?>(null) }
    Scaffold(topBar = { TopAppBar(title = { Text("الإعدادات والحماية") }) }) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text("وجهة استلام HTTPS", style = MaterialTheme.typography.titleMedium)
            Text("اختيارية. يجب أن تتحقق من توقيع الرسالة وتعيد ack موقّعاً؛ HTTP 200 وحده لا يعني استلاماً.", style = MaterialTheme.typography.bodySmall)
            OutlinedTextField(value = endpoint, onValueChange = { endpoint = it }, label = { Text("https://…") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
            Button(onClick = {
                runCatching { SecurityManager.setSyncEndpoint(context, endpoint.ifBlank { null }) }
                    .onSuccess { message = "حُفظت الوجهة محلياً" }
                    .onFailure { message = "يجب أن يبدأ العنوان بـ https://" }
            }, modifier = Modifier.fillMaxWidth()) { Text("حفظ وجهة الاستلام") }
            OutlinedButton(onClick = {
                val intent = Intent(DevicePolicyManager.ACTION_ADD_DEVICE_ADMIN).apply {
                    putExtra(DevicePolicyManager.EXTRA_DEVICE_ADMIN, ComponentName(context, FamilyRescueDeviceAdminReceiver::class.java))
                    putExtra(DevicePolicyManager.EXTRA_ADD_EXPLANATION, "يساعد على مراقبة محاولات القفل. ليس Device Owner ولا يمنح صلاحيات نظام.")
                }
                context.startActivity(intent)
            }, modifier = Modifier.fillMaxWidth()) { Text("طلب تفعيل مدير الجهاز") }
            Text("مدير الجهاز ≠ Device Owner ≠ priv-app. لا تظهر أي صلاحية نظام هنا لمجرد إضافتها إلى Manifest.", style = MaterialTheme.typography.bodySmall)
            message?.let { Text(it, color = MaterialTheme.colorScheme.primary) }
            TextButton(onClick = { navController.popBackStack() }) { Text("رجوع") }
        }
    }
}
