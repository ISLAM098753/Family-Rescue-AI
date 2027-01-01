package com.familyrescue.ui

import android.content.Context
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import com.familyrescue.emergency.EmergencyManager
import com.familyrescue.security.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

@Composable
fun AccessGate(context: Context, onUnlocked: () -> Unit) {
    var setup by remember { mutableStateOf(SecurityManager.isFirstRun(context)) }
    MaterialTheme {
        Surface(modifier = Modifier.fillMaxSize()) {
            if (setup) SetupScreen(context) {
                setup = false
            } else LockScreen(context, onUnlocked)
        }
    }
}

@Composable
private fun SetupScreen(context: Context, onComplete: () -> Unit) {
    var normal by remember { mutableStateOf("") }
    var normalAgain by remember { mutableStateOf("") }
    var duress by remember { mutableStateOf("") }
    var duressAgain by remember { mutableStateOf("") }
    var error by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    Column(Modifier.fillMaxSize().padding(24.dp), verticalArrangement = Arrangement.Center) {
        Text("إعداد الحماية", style = MaterialTheme.typography.headlineMedium)
        Text("أنشئ كلمتين مختلفتين. لن تظهر كلمة الاستغاثة في أي شاشة بعد ذلك.", modifier = Modifier.padding(vertical = 8.dp))
        SecretField("كلمة المرور الحقيقية", normal) { normal = it }
        SecretField("تأكيد كلمة المرور الحقيقية", normalAgain) { normalAgain = it }
        SecretField("كلمة مرور الاستغاثة", duress) { duress = it }
        SecretField("تأكيد كلمة مرور الاستغاثة", duressAgain) { duressAgain = it }
        error?.let { Text(it, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(vertical = 8.dp)) }
        Button(
            enabled = !busy,
            modifier = Modifier.fillMaxWidth().padding(top = 12.dp),
            onClick = {
                error = when {
                    normal.length < 6 || duress.length < 6 -> "استخدم ستة أحرف على الأقل"
                    normal != normalAgain || duress != duressAgain -> "التأكيد غير متطابق"
                    normal == duress -> "يجب أن تختلف الكلمتان"
                    else -> null
                }
                if (error != null) return@Button
                busy = true
                scope.launch {
                    withContext(Dispatchers.Default) {
                        SecurityManager.storePassword(context, SecurityManager.PASSWORD_TYPE_NORMAL, PasswordHashing.hashPassword(normal))
                        SecurityManager.storePassword(context, SecurityManager.PASSWORD_TYPE_DURESS, PasswordHashing.hashPassword(duress))
                    }
                    SecurityManager.setFirstRunComplete(context)
                    normal = ""; normalAgain = ""; duress = ""; duressAgain = ""
                    busy = false
                    onComplete()
                }
            },
        ) { Text(if (busy) "جارٍ حفظ الحماية…" else "حفظ ومتابعة") }
    }
}

@Composable
private fun LockScreen(context: Context, onUnlocked: () -> Unit) {
    var input by remember { mutableStateOf("") }
    var error by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    val gate = remember { AttemptGate() }
    val scope = rememberCoroutineScope()
    Column(Modifier.fillMaxSize().padding(24.dp), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
        Text("Family Rescue AI", style = MaterialTheme.typography.headlineMedium)
        SecretField("كلمة المرور", input) { input = it }
        error?.let { Text(it, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(vertical = 8.dp)) }
        Button(
            enabled = !busy,
            modifier = Modifier.fillMaxWidth().padding(top = 12.dp),
            onClick = {
                val now = System.currentTimeMillis()
                if (gate.beforeAttempt(now) == UnlockKind.LOCKED) {
                    error = "انتظر ${gate.remaining(now) / 1000 + 1} ثانية"
                    return@Button
                }
                busy = true
                scope.launch {
                    val decision = withContext(Dispatchers.Default) {
                        UnlockPolicy.decide(
                            input,
                            SecurityManager.getStoredPassword(context, SecurityManager.PASSWORD_TYPE_NORMAL),
                            SecurityManager.getStoredPassword(context, SecurityManager.PASSWORD_TYPE_DURESS),
                        )
                    }
                    gate.onResult(decision, System.currentTimeMillis())
                    input = ""
                    busy = false
                    when (decision) {
                        UnlockKind.NORMAL -> { error = null; onUnlocked() }
                        UnlockKind.DURESS -> {
                            // نفس الانتقال ونفس الواجهة؛ لا تظهر أي إشارة إلى الوضع السري.
                            EmergencyManager.triggerEmergency(context, "duress_password", "فتح بكلمة الاستغاثة")
                            error = null
                            onUnlocked()
                        }
                        else -> error = "كلمة المرور غير صحيحة"
                    }
                }
            },
        ) { Text(if (busy) "جارٍ الفتح…" else "فتح") }
    }
}

@Composable
private fun SecretField(label: String, value: String, onChange: (String) -> Unit) {
    OutlinedTextField(
        value = value,
        onValueChange = onChange,
        label = { Text(label) },
        singleLine = true,
        visualTransformation = PasswordVisualTransformation(),
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
        modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp),
    )
}
