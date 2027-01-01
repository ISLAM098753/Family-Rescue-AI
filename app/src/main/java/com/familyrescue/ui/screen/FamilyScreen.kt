@file:OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)
package com.familyrescue.ui.screen

import android.Manifest
import android.content.pm.PackageManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import com.familyrescue.data.dao.AppDatabase
import com.familyrescue.data.entity.FamilyMember
import com.familyrescue.ui.NavigationController
import kotlinx.coroutines.launch
import java.util.UUID

@Composable
fun FamilyScreen(navController: NavigationController) {
    val context = LocalContext.current
    val dao = remember { AppDatabase.getDatabase(context).familyMemberDao() }
    val members by dao.getAllMembers().collectAsState(initial = emptyList())
    val scope = rememberCoroutineScope()
    var name by remember { mutableStateOf("") }
    var phone by remember { mutableStateOf("") }
    var message by remember { mutableStateOf<String?>(null) }
    var smsGranted by remember { mutableStateOf(ContextCompat.checkSelfPermission(context, Manifest.permission.SEND_SMS) == PackageManager.PERMISSION_GRANTED) }
    val permission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {
        smsGranted = it
        message = if (it) "سُمح بإرسال SMS للأرقام الموثوقة" else "رُفضت الصلاحية؛ لن يدّعي التطبيق إرسال SMS"
    }
    Scaffold(topBar = { TopAppBar(title = { Text("جهات الإنقاذ الموثوقة") }) }) { padding ->
        LazyColumn(Modifier.fillMaxSize().padding(padding).padding(20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item {
                Text("تُرسل الاستغاثة فقط إلى الجهات المعلّمة كموثوقة.", style = MaterialTheme.typography.bodyMedium)
                OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("الاسم") }, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = phone, onValueChange = { phone = it }, label = { Text("رقم الهاتف") }, modifier = Modifier.fillMaxWidth())
                Button(onClick = {
                    if (name.isBlank() || phone.isBlank()) { message = "أدخل الاسم ورقم الهاتف"; return@Button }
                    scope.launch {
                        dao.insert(FamilyMember(UUID.randomUUID().toString(), name.trim(), phone.trim(), trustLevel = 2, isTrusted = true))
                        name = ""; phone = ""; message = "حُفظت الجهة محلياً في القاعدة المشفرة"
                    }
                }, modifier = Modifier.fillMaxWidth()) { Text("إضافة جهة موثوقة") }
                if (!smsGranted) OutlinedButton(onClick = { permission.launch(Manifest.permission.SEND_SMS) }, modifier = Modifier.fillMaxWidth()) {
                    Text("السماح بإرسال SMS عند الاستغاثة")
                }
                message?.let { Text(it, color = MaterialTheme.colorScheme.primary) }
            }
            items(members, key = { it.deviceId }) { member ->
                Card(Modifier.fillMaxWidth()) {
                    Row(Modifier.padding(16.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                        Column(Modifier.weight(1f)) { Text(member.name); Text(member.phoneNumber ?: "بلا هاتف", style = MaterialTheme.typography.bodySmall) }
                        TextButton(onClick = { scope.launch { dao.delete(member.deviceId) } }) { Text("حذف") }
                    }
                }
            }
            item { TextButton(onClick = { navController.popBackStack() }) { Text("رجوع") } }
        }
    }
}
