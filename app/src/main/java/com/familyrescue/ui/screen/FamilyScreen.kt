package com.familyrescue.ui.screen

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.familyrescue.ui.NavigationController

@Composable
fun FamilyScreen(navController: NavigationController) {
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(text = "أفراد العائلة") },
                colors = androidx.compose.material3.TopAppBarDefaults.topAppBarColors(),
                navigationIcon = {
                    androidx.compose.material3.IconButton(onClick = { navController.navigate("home") }) {
                        androidx.compose.material3.Icon(
                            imageVector = androidx.compose.material.icons.Icons.Filled.ArrowBack,
                            contentDescription = "العودة"
                        )
                    }
                }
            )
        }
    ) { paddingValues ->
        Column(
            modifier = Modifier.fillMaxSize().padding(paddingValues),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(
                text = "إدارة أفراد العائلة والأجهزة الموثوقة",
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.onSurface
            )
            Button(
                onClick = { /* إضافة فرد جديد */ },
                modifier = Modifier.padding(top = 24.dp)
            ) {
                Text(text = "إضافة فرد عائلتي")
            }
        }
    }
}
