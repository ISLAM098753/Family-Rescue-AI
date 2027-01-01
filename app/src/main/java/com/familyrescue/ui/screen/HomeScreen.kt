@file:OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)

package com.familyrescue.ui.screen

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material.icons.filled.Group
import com.familyrescue.ui.NavigationController
import com.familyrescue.emergency.EmergencyManager
import androidx.compose.ui.platform.LocalContext

@Composable
fun HomeScreen(navController: NavigationController) {
    val context = LocalContext.current
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(text = "Family Rescue AI") },
                colors = androidx.compose.material3.TopAppBarDefaults.topAppBarColors()
            )
        }
    ) { paddingValues ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            Text(
                text = "مرحباً بك في نظام Family Rescue AI",
                style = MaterialTheme.typography.titleLarge,
                color = MaterialTheme.colorScheme.onSurface
            )
            Text(
                text = "نظام أمان عائلي واستغاثة وتتبع الأجهزة الموثوقة",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )

            Button(
                onClick = { navController.navigate("family") },
                modifier = Modifier.padding(top = 24.dp),
                colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.primary)
            ) {
                Icon(
                    imageVector = Icons.Filled.Group,
                    contentDescription = "أفراد العائلة",
                    tint = MaterialTheme.colorScheme.onPrimary
                )
                Text(text = "أفراد العائلة")
            }

            Button(
                onClick = {
                    EmergencyManager.triggerEmergency(context, "sos_button", "استغاثة فورية من الصفحة الرئيسية")
                    navController.navigate("emergency")
                },
                modifier = Modifier.padding(top = 12.dp),
                colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.errorContainer)
            ) {
                Icon(
                    imageVector = Icons.Filled.Warning,
                    contentDescription = "حالة طوارئ",
                    tint = MaterialTheme.colorScheme.onErrorContainer
                )
                Text(text = "استغاثة فورية")
            }

            Button(
                onClick = { navController.navigate("settings") },
                modifier = Modifier.padding(top = 12.dp)
            ) {
                Text(text = "الإعدادات وقناة الاستلام")
            }
        }
    }
}
