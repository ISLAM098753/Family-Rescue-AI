package com.familyrescue.ui

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.familyrescue.ui.screen.HomeScreen
import com.familyrescue.ui.screen.FamilyScreen
import com.familyrescue.ui.screen.EmergencyScreen
import com.familyrescue.ui.screen.SettingsScreen

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            FamilyRescueApp()
        }
    }
}

@Composable
fun FamilyRescueApp() {
    val navController = rememberNavController()

    MaterialTheme {
        Surface(
            modifier = Modifier.fillMaxSize(),
            color = MaterialTheme.colorScheme.background
        ) {
            NavHost(
                navController = navController,
                startDestination = "home"
            ) {
                composable("home") { HomeScreen(navController) }
                composable("family") { FamilyScreen(navController) }
                composable("emergency") { EmergencyScreen(navController) }
                composable("settings") { SettingsScreen(navController) }
            }
        }
    }
}
