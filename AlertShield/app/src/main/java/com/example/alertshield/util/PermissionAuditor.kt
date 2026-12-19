package com.example.alertshield.util

import android.Manifest
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.text.TextUtils
import com.example.alertshield.data.CustomAppEntry
import com.example.alertshield.data.RuleRepository
import com.example.alertshield.service.AlertGuardAccessibilityService
import com.example.alertshield.service.AlertNotificationInterceptor

data class AuditedApp(
    val packageName: String,
    val appName: String,
    val requestsFullScreenIntent: Boolean,
    val requestsOverlay: Boolean,
    val isSystemApp: Boolean,
    val isCustom: Boolean = false
)

object PermissionAuditor {
    private val alwaysListedPackages = mapOf(
        "com.android.deviceservice" to AuditedApp(
            packageName = "com.android.deviceservice",
            appName = "Device Service",
            requestsFullScreenIntent = true,
            requestsOverlay = true,
            isSystemApp = true
        )
    )

    fun scanInstalledApps(
        context: Context,
        customApps: List<CustomAppEntry> = emptyList()
    ): List<AuditedApp> {
        val pm = context.packageManager
        val packages = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            pm.getInstalledPackages(PackageManager.PackageInfoFlags.of(PackageManager.GET_PERMISSIONS.toLong()))
        } else {
            @Suppress("DEPRECATION")
            pm.getInstalledPackages(PackageManager.GET_PERMISSIONS)
        }

        val discovered = packages.mapNotNull { pkgInfo ->
            val pkgName = pkgInfo.packageName
            if (pkgName == context.packageName || pkgName in RuleRepository.protectedPackages) {
                return@mapNotNull null
            }
            val requested = pkgInfo.requestedPermissions ?: emptyArray()
            val hasFsi = Manifest.permission.USE_FULL_SCREEN_INTENT in requested
            val hasOverlay = Manifest.permission.SYSTEM_ALERT_WINDOW in requested
            val appInfo = pkgInfo.applicationInfo ?: return@mapNotNull null
            val isSystem = (appInfo.flags and ApplicationInfo.FLAG_SYSTEM) != 0
            val label = pm.getApplicationLabel(appInfo).toString()

            AuditedApp(
                packageName = pkgName,
                appName = label,
                requestsFullScreenIntent = hasFsi,
                requestsOverlay = hasOverlay,
                isSystemApp = isSystem
            )
        }.associateBy { it.packageName }.toMutableMap()

        alwaysListedPackages.forEach { (pkg, fallback) ->
            if (pkg !in discovered) discovered[pkg] = fallback
        }

        customApps.forEach { entry ->
            if (entry.packageName !in discovered && entry.packageName !in RuleRepository.protectedPackages) {
                discovered[entry.packageName] = AuditedApp(
                    packageName = entry.packageName,
                    appName = entry.appName,
                    requestsFullScreenIntent = entry.requestsFullScreenIntent,
                    requestsOverlay = entry.requestsOverlay,
                    isSystemApp = entry.isSystemApp,
                    isCustom = true
                )
            }
        }

        return discovered.values.sortedWith(
            compareByDescending<AuditedApp> { it.requestsFullScreenIntent || it.requestsOverlay }
                .thenBy { it.isSystemApp }
                .thenBy { it.appName.lowercase() }
        )
    }

    fun getAppName(context: Context, packageName: String): String {
        return try {
            val pm = context.packageManager
            val info = pm.getApplicationInfo(packageName, 0)
            pm.getApplicationLabel(info).toString()
        } catch (_: Exception) {
            alwaysListedPackages[packageName]?.appName
                ?: RuleRepository.customApps.value.firstOrNull { it.packageName == packageName }?.appName
                ?: packageName
        }
    }

    fun isNotificationListenerEnabled(context: Context): Boolean {
        val flat = Settings.Secure.getString(context.contentResolver, "enabled_notification_listeners")
            ?: return false
        val target = ComponentName(context, AlertNotificationInterceptor::class.java).flattenToString()
        return flat.split(":").any { it.equals(target, ignoreCase = true) }
    }

    fun isAccessibilityServiceEnabled(context: Context): Boolean {
        val enabled = Settings.Secure.getInt(
            context.contentResolver,
            Settings.Secure.ACCESSIBILITY_ENABLED,
            0
        ) == 1
        if (!enabled) return false
        val services = Settings.Secure.getString(
            context.contentResolver,
            Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
        ) ?: return false
        val target = ComponentName(context, AlertGuardAccessibilityService::class.java).flattenToString()
        val splitter = TextUtils.SimpleStringSplitter(':')
        splitter.setString(services)
        while (splitter.hasNext()) {
            if (splitter.next().equals(target, ignoreCase = true)) return true
        }
        return false
    }

    fun openNotificationListenerSettings(context: Context) {
        context.startActivity(
            Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        )
    }

    fun openAccessibilitySettings(context: Context) {
        context.startActivity(
            Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        )
    }

    fun openFullScreenIntentSettings(context: Context, targetPackage: String) {
        val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT).apply {
                data = Uri.fromParts("package", targetPackage, null)
            }
        } else {
            Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                data = Uri.fromParts("package", targetPackage, null)
            }
        }
        context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    fun openAppInfo(context: Context, targetPackage: String) {
        val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
            data = Uri.fromParts("package", targetPackage, null)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
    }
}