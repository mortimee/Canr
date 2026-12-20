package com.example.alertshield.util

import android.Manifest
import android.app.AppOpsManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Process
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
    val uid: Int = -1,
    val uidLabel: String = "app",
    val isSamsungApp: Boolean = false,
    val isKernelOrCore: Boolean = false,
    val isCustom: Boolean = false
)

object PermissionAuditor {
    private val kernelAndCoreUids = listOf(
        AuditedApp("kernel:linux", "Linux Kernel / root", false, false, true, uid = 0, uidLabel = "root / kernel", isKernelOrCore = true),
        AuditedApp("kernel:system_server", "Android System Server", false, true, true, uid = 1000, uidLabel = "system", isKernelOrCore = true),
        AuditedApp("kernel:radio", "Radio / RIL Daemon", false, false, true, uid = 1001, uidLabel = "radio", isKernelOrCore = true),
        AuditedApp("kernel:bluetooth", "Bluetooth Subsystem", false, false, true, uid = 1002, uidLabel = "bluetooth", isKernelOrCore = true),
        AuditedApp("kernel:graphics", "SurfaceFlinger / Graphics", false, true, true, uid = 1003, uidLabel = "graphics", isKernelOrCore = true),
        AuditedApp("kernel:audio", "Audio Server", false, false, true, uid = 1005, uidLabel = "audio", isKernelOrCore = true),
        AuditedApp("kernel:logd", "System Log Daemon (logd)", false, false, true, uid = 1036, uidLabel = "logd", isKernelOrCore = true),
        AuditedApp("kernel:shell", "ADB Shell Daemon", false, false, true, uid = 2000, uidLabel = "shell", isKernelOrCore = true)
    )

    private val alwaysListedPackages = mapOf(
        "com.android.deviceservice" to AuditedApp("com.android.deviceservice", "Device Service", true, true, true, uid = 1000, uidLabel = "system"),
        "com.samsung.android.kgclient" to AuditedApp("com.samsung.android.kgclient", "KG Agent (Knox Guard Client)", true, true, true, uid = 1000, uidLabel = "system", isSamsungApp = true),
        "com.samsung.android.rlc" to AuditedApp("com.samsung.android.rlc", "Remote Lock Control (RLC)", true, true, true, uid = 1000, uidLabel = "system", isSamsungApp = true),
        "com.samsung.klmsagent" to AuditedApp("com.samsung.klmsagent", "KLMS Agent (Knox License)", false, true, true, uid = 1000, uidLabel = "system", isSamsungApp = true),
        "com.samsung.android.knox.containercore" to AuditedApp("com.samsung.android.knox.containercore", "Knox Container Core", false, true, true, uid = 1000, uidLabel = "system", isSamsungApp = true),
        "com.samsung.android.knox.attestation" to AuditedApp("com.samsung.android.knox.attestation", "Knox Attestation", false, false, true, uid = 1000, uidLabel = "system", isSamsungApp = true),
        "com.samsung.android.knox.analytics.uploader" to AuditedApp("com.samsung.android.knox.analytics.uploader", "Knox Analytics Uploader", false, false, true, uid = 1000, uidLabel = "system", isSamsungApp = true),
        "com.sec.enterprise.knox.cloudmdm.smdms" to AuditedApp("com.sec.enterprise.knox.cloudmdm.smdms", "Knox Cloud MDM (smdms)", true, true, true, uid = 1000, uidLabel = "system", isSamsungApp = true),
        "com.samsung.android.mdm" to AuditedApp("com.samsung.android.mdm", "Samsung MDM App", false, true, true, uid = 1000, uidLabel = "system", isSamsungApp = true),
        "com.samsung.android.app.omcagent" to AuditedApp("com.samsung.android.app.omcagent", "OMC Agent", false, true, true, uid = 1000, uidLabel = "system", isSamsungApp = true),
        "com.samsung.android.cidmanager" to AuditedApp("com.samsung.android.cidmanager", "CID Manager", false, true, true, uid = 1000, uidLabel = "system", isSamsungApp = true),
        "com.samsung.android.svcagent" to AuditedApp("com.samsung.android.svcagent", "Samsung SVC Agent", false, true, true, uid = 1000, uidLabel = "system", isSamsungApp = true),
        "com.samsung.android.dqagent" to AuditedApp("com.samsung.android.dqagent", "Device Quality Agent", false, false, true, uid = 1000, uidLabel = "system", isSamsungApp = true),
        "com.samsung.android.diagmonagent" to AuditedApp("com.samsung.android.diagmonagent", "DiagMonAgent", false, false, true, uid = 1000, uidLabel = "system", isSamsungApp = true),
        "com.wssyncmldm" to AuditedApp("com.wssyncmldm", "Software Update (FOTA)", true, true, true, uid = 1000, uidLabel = "system", isSamsungApp = true),
        "com.sec.android.soagent" to AuditedApp("com.sec.android.soagent", "Software Update Agent", true, false, true, uid = 1000, uidLabel = "system", isSamsungApp = true),
        "com.samsung.android.sdm.config" to AuditedApp("com.samsung.android.sdm.config", "Configuration Update", false, false, true, uid = 1000, uidLabel = "system", isSamsungApp = true),
        "com.samsung.android.fmm" to AuditedApp("com.samsung.android.fmm", "Find My Mobile", true, true, true, uid = 1000, uidLabel = "system", isSamsungApp = true),
        "com.samsung.android.lool" to AuditedApp("com.samsung.android.lool", "Device Care", false, true, true, uid = 1000, uidLabel = "system", isSamsungApp = true),
        "com.samsung.android.sm.devicesecurity" to AuditedApp("com.samsung.android.sm.devicesecurity", "Device Protection", false, true, true, uid = 1000, uidLabel = "system", isSamsungApp = true),
        "com.samsung.android.rubin.app" to AuditedApp("com.samsung.android.rubin.app", "Customization Service", false, false, true, uid = -1, uidLabel = "app", isSamsungApp = true),
        "com.samsung.android.osp.app" to AuditedApp("com.samsung.android.osp.app", "Samsung Account", true, true, true, uid = -1, uidLabel = "app", isSamsungApp = true),
        "com.samsung.android.mobileservice" to AuditedApp("com.samsung.android.mobileservice", "Samsung Experience Service", false, true, true, uid = -1, uidLabel = "app", isSamsungApp = true),
        "com.samsung.android.bixby.agent" to AuditedApp("com.samsung.android.bixby.agent", "Bixby Voice", true, true, true, uid = -1, uidLabel = "app", isSamsungApp = true),
        "com.samsung.android.app.spage" to AuditedApp("com.samsung.android.app.spage", "Samsung Free", false, false, true, uid = -1, uidLabel = "app", isSamsungApp = true),
        "com.samsung.android.app.routines" to AuditedApp("com.samsung.android.app.routines", "Modes and Routines", false, true, true, uid = -1, uidLabel = "app", isSamsungApp = true),
        "com.samsung.android.game.gos" to AuditedApp("com.samsung.android.game.gos", "Game Optimizing Service", false, true, true, uid = 1000, uidLabel = "system", isSamsungApp = true),
        "com.samsung.android.beaconmanager" to AuditedApp("com.samsung.android.beaconmanager", "SmartThings Framework", false, true, true, uid = -1, uidLabel = "app", isSamsungApp = true),
        "com.samsung.android.allshare.service.mediashare" to AuditedApp("com.samsung.android.allshare.service.mediashare", "Smart View / Nearby Service", false, true, true, uid = -1, uidLabel = "app", isSamsungApp = true),
        "com.samsung.android.smartswitchassistant" to AuditedApp("com.samsung.android.smartswitchassistant", "Smart Switch Agent", false, true, true, uid = 1000, uidLabel = "system", isSamsungApp = true),
        "com.samsung.android.forest" to AuditedApp("com.samsung.android.forest", "Digital Wellbeing", false, true, true, uid = 1000, uidLabel = "system", isSamsungApp = true),
        "com.samsung.android.privateshare" to AuditedApp("com.samsung.android.privateshare", "Private Share", false, false, true, uid = -1, uidLabel = "app", isSamsungApp = true),
        "com.samsung.android.app.smartcapture" to AuditedApp("com.samsung.android.app.smartcapture", "Samsung Capture", false, true, true, uid = -1, uidLabel = "app", isSamsungApp = true),
        "com.samsung.android.themestore" to AuditedApp("com.samsung.android.themestore", "Galaxy Themes", false, false, true, uid = -1, uidLabel = "app", isSamsungApp = true),
        "com.sec.android.app.samsungapps" to AuditedApp("com.sec.android.app.samsungapps", "Galaxy Store", true, true, true, uid = -1, uidLabel = "app", isSamsungApp = true),
        "com.sec.android.app.launcher" to AuditedApp("com.sec.android.app.launcher", "One UI Home", false, true, true, uid = -1, uidLabel = "app", isSamsungApp = true),
        "com.sec.imsservice" to AuditedApp("com.sec.imsservice", "Samsung IMS Service", false, false, true, uid = 1000, uidLabel = "system", isSamsungApp = true),
        "com.sec.android.daemonapp" to AuditedApp("com.sec.android.daemonapp", "Samsung Weather Daemon", false, false, true, uid = -1, uidLabel = "app", isSamsungApp = true),
        "com.samsung.android.messaging" to AuditedApp("com.samsung.android.messaging", "Samsung Messages", true, true, true, uid = -1, uidLabel = "app", isSamsungApp = true),
        "com.samsung.android.calendar" to AuditedApp("com.samsung.android.calendar", "Samsung Calendar", true, false, true, uid = -1, uidLabel = "app", isSamsungApp = true),
        "com.samsung.android.app.contacts" to AuditedApp("com.samsung.android.app.contacts", "Samsung Contacts", false, true, true, uid = -1, uidLabel = "app", isSamsungApp = true),
        "com.samsung.android.dialer" to AuditedApp("com.samsung.android.dialer", "Samsung Phone", true, true, true, uid = 1001, uidLabel = "radio", isSamsungApp = true),
        "com.sec.android.app.clockpackage" to AuditedApp("com.sec.android.app.clockpackage", "Samsung Clock", true, false, true, uid = -1, uidLabel = "app", isSamsungApp = true)
    )

    fun resolveUidLabel(uid: Int, isKernelOrCore: Boolean = false): String {
        return when (uid) {
            0 -> "root / kernel"
            1000 -> "system"
            1001 -> "radio"
            1002 -> "bluetooth"
            1003 -> "graphics"
            1005 -> "audio"
            1036 -> "logd"
            2000 -> "shell"
            else -> if (isKernelOrCore) "kernel / core" else "app"
        }
    }

    fun isSamsungPackage(packageName: String): Boolean {
        return packageName.startsWith("com.samsung.") ||
            packageName.startsWith("com.sec.") ||
            packageName == "com.wssyncmldm"
    }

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
            if (pkgName == context.packageName) {
                return@mapNotNull null
            }
            val requested = pkgInfo.requestedPermissions ?: emptyArray()
            val hasFsi = Manifest.permission.USE_FULL_SCREEN_INTENT in requested
            val hasOverlay = Manifest.permission.SYSTEM_ALERT_WINDOW in requested
            val appInfo = pkgInfo.applicationInfo ?: return@mapNotNull null
            val isSystem = (appInfo.flags and ApplicationInfo.FLAG_SYSTEM) != 0 ||
                (appInfo.flags and ApplicationInfo.FLAG_UPDATED_SYSTEM_APP) != 0
            val appUid = appInfo.uid
            val label = pm.getApplicationLabel(appInfo).toString()

            AuditedApp(
                packageName = pkgName,
                appName = if (label.isNotBlank()) label else pkgName,
                requestsFullScreenIntent = hasFsi,
                requestsOverlay = hasOverlay || isSystem,
                isSystemApp = isSystem,
                uid = appUid,
                uidLabel = resolveUidLabel(appUid),
                isSamsungApp = isSamsungPackage(pkgName)
            )
        }.associateBy { it.packageName }.toMutableMap()

        kernelAndCoreUids.forEach { entry ->
            discovered[entry.packageName] = entry
        }

        alwaysListedPackages.forEach { (pkg, fallback) ->
            if (pkg !in discovered) discovered[pkg] = fallback
        }

        customApps.forEach { entry ->
            if (entry.packageName !in discovered) {
                discovered[entry.packageName] = AuditedApp(
                    packageName = entry.packageName,
                    appName = entry.appName,
                    requestsFullScreenIntent = entry.requestsFullScreenIntent,
                    requestsOverlay = entry.requestsOverlay,
                    isSystemApp = entry.isSystemApp,
                    uid = -1,
                    uidLabel = if (entry.isSystemApp) "system" else "app",
                    isSamsungApp = isSamsungPackage(entry.packageName),
                    isCustom = true
                )
            }
        }

        return discovered.values.sortedWith(
            compareByDescending<AuditedApp> { it.isKernelOrCore }
                .thenByDescending { it.isSystemApp }
                .thenByDescending { it.requestsFullScreenIntent || it.requestsOverlay }
                .thenBy { it.appName.lowercase() }
        )
    }

    fun getAppName(context: Context, packageName: String): String {
        if (packageName.startsWith("kernel:")) {
            return kernelAndCoreUids.firstOrNull { it.packageName == packageName }?.appName ?: packageName
        }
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

    fun canDrawOverlays(context: Context): Boolean {
        return Settings.canDrawOverlays(context)
    }

    fun canWriteSystemSettings(context: Context): Boolean {
        return Settings.System.canWrite(context)
    }

    fun hasUsageStatsPermission(context: Context): Boolean {
        val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as? AppOpsManager
            ?: return false
        val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            appOps.unsafeCheckOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                context.packageName
            )
        } else {
            @Suppress("DEPRECATION")
            appOps.checkOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                context.packageName
            )
        }
        return mode == AppOpsManager.MODE_ALLOWED
    }

    fun getScreenOffTimeoutMs(context: Context): Int {
        return try {
            Settings.System.getInt(
                context.contentResolver,
                Settings.System.SCREEN_OFF_TIMEOUT,
                60_000
            )
        } catch (_: Exception) {
            60_000
        }
    }

    fun setScreenOffTimeoutMs(context: Context, timeoutMs: Int): Boolean {
        if (!canWriteSystemSettings(context)) return false
        return try {
            Settings.System.putInt(
                context.contentResolver,
                Settings.System.SCREEN_OFF_TIMEOUT,
                timeoutMs.coerceIn(15_000, 600_000)
            )
            true
        } catch (_: Exception) {
            false
        }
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

    fun openOverlayPermissionSettings(context: Context) {
        val intent = Intent(
            Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
            Uri.fromParts("package", context.packageName, null)
        ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
    }

    fun openWriteSettingsPermission(context: Context) {
        val intent = Intent(
            Settings.ACTION_MANAGE_WRITE_SETTINGS,
            Uri.fromParts("package", context.packageName, null)
        ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
    }

    fun openUsageStatsSettings(context: Context) {
        val intent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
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

    fun isIgnoringBatteryOptimizations(context: Context): Boolean {
        val pm = context.getSystemService(Context.POWER_SERVICE) as? android.os.PowerManager
            ?: return false
        return pm.isIgnoringBatteryOptimizations(context.packageName)
    }

    fun openBatteryOptimizationSettings(context: Context) {
        try {
            val intent = Intent(
                Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                Uri.fromParts("package", context.packageName, null)
            ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(intent)
        } catch (_: Exception) {
            try {
                context.startActivity(
                    Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                )
            } catch (_: Exception) {
            }
        }
    }

    fun buildElevatedAdbCommands(selfPackage: String, blockedPackages: Collection<String>): String {
        val lines = mutableListOf(
            "adb shell dumpsys deviceidle whitelist +$selfPackage"
        )
        blockedPackages.filter { !it.startsWith("kernel:") }.sorted().forEach { pkg ->
            lines.add("adb shell appops set $pkg SYSTEM_ALERT_WINDOW ignore")
            lines.add("adb shell appops set $pkg USE_FULL_SCREEN_INTENT deny")
            lines.add("adb shell cmd appops set $pkg POST_NOTIFICATION ignore")
        }
        return lines.joinToString("\n")
    }
}