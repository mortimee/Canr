package com.example.alertshield

import android.app.ActivityManager
import android.content.Context
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Apps
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.OpenInNew
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.example.alertshield.data.BlockedEvent
import com.example.alertshield.data.CustomAppEntry
import com.example.alertshield.data.RuleRepository
import com.example.alertshield.service.AlertStandbyService
import com.example.alertshield.util.AuditedApp
import com.example.alertshield.util.PermissionAuditor
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        RuleRepository.init(this)
        applyHighRefreshRate()
        applyLockScreenPolicy(RuleRepository.lockScreenLaunchEnabled.value)
        applyPrivacyHardening(
            antiSpyEnabled = RuleRepository.antiSpyEnabled.value,
            hideFromRecents = RuleRepository.hideFromRecentsEnabled.value
        )

        if (RuleRepository.standbyEnabled.value) {
            AlertStandbyService.startStandby(this)
        }

        setContent {
            val lockScreenEnabled by RuleRepository.lockScreenLaunchEnabled.collectAsState()
            val antiSpyEnabled by RuleRepository.antiSpyEnabled.collectAsState()
            val hideFromRecents by RuleRepository.hideFromRecentsEnabled.collectAsState()
            val standbyEnabled by RuleRepository.standbyEnabled.collectAsState()

            LaunchedEffect(lockScreenEnabled) {
                applyLockScreenPolicy(lockScreenEnabled)
            }

            LaunchedEffect(antiSpyEnabled, hideFromRecents) {
                applyPrivacyHardening(antiSpyEnabled, hideFromRecents)
            }

            LaunchedEffect(standbyEnabled) {
                if (standbyEnabled) {
                    AlertStandbyService.startStandby(this@MainActivity)
                } else {
                    AlertStandbyService.stopStandby(this@MainActivity)
                }
            }

            MaterialTheme {
                AlertShieldApp()
            }
        }
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        applyHighRefreshRate()
    }

    private fun applyHighRefreshRate() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            val display = display ?: return
            val modes = display.supportedModes
            val mode120hz = modes.maxByOrNull { it.refreshRate }
            if (mode120hz != null) {
                window.attributes = window.attributes.apply {
                    preferredDisplayModeId = mode120hz.modeId
                }
            }
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            window.attributes = window.attributes.apply {
                preferredRefreshRate = 120f
            }
        }
    }

    private fun applyLockScreenPolicy(enabled: Boolean) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(enabled)
            setTurnScreenOn(enabled)
        } else {
            @Suppress("DEPRECATION")
            if (enabled) {
                window.addFlags(
                    WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                        WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                )
            } else {
                window.clearFlags(
                    WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                        WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                )
            }
        }
    }

    private fun applyPrivacyHardening(antiSpyEnabled: Boolean, hideFromRecents: Boolean) {
        if (antiSpyEnabled) {
            window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
        } else {
            window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            window.setHideOverlayWindows(antiSpyEnabled)
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            setRecentsScreenshotEnabled(!antiSpyEnabled)
        }

        window.decorView.filterTouchesWhenObscured = antiSpyEnabled

        val am = getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager
        am?.appTasks?.firstOrNull()?.setExcludeFromRecents(hideFromRecents)
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AlertShieldApp() {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    var selectedTab by remember { mutableIntStateOf(0) }
    var notifEnabled by remember { mutableStateOf(PermissionAuditor.isNotificationListenerEnabled(context)) }
    var accessEnabled by remember { mutableStateOf(PermissionAuditor.isAccessibilityServiceEnabled(context)) }
    var overlayEnabled by remember { mutableStateOf(PermissionAuditor.canDrawOverlays(context)) }
    var writeSettingsEnabled by remember { mutableStateOf(PermissionAuditor.canWriteSystemSettings(context)) }
    var usageAccessEnabled by remember { mutableStateOf(PermissionAuditor.hasUsageStatsPermission(context)) }
    var batteryUnrestricted by remember { mutableStateOf(PermissionAuditor.isIgnoringBatteryOptimizations(context)) }
    var auditedApps by remember { mutableStateOf<List<AuditedApp>>(emptyList()) }
    var isLoadingApps by remember { mutableStateOf(true) }
    var showAddDialog by remember { mutableStateOf(false) }

    val shieldEnabled by RuleRepository.isShieldEnabled.collectAsState()
    val lockScreenEnabled by RuleRepository.lockScreenLaunchEnabled.collectAsState()
    val antiSpyEnabled by RuleRepository.antiSpyEnabled.collectAsState()
    val hideFromRecents by RuleRepository.hideFromRecentsEnabled.collectAsState()
    val standbyEnabled by RuleRepository.standbyEnabled.collectAsState()
    val ipPreference by RuleRepository.ipPreference.collectAsState()
    val highOsEnabled by RuleRepository.highOsEnforcementEnabled.collectAsState()
    val blockSmallPopups by RuleRepository.blockSmallPopupsEnabled.collectAsState()
    val escalateHome by RuleRepository.escalateHomeEnabled.collectAsState()
    val suppressAllHeadsUp by RuleRepository.suppressAllHeadsUpEnabled.collectAsState()
    val bootAutoStart by RuleRepository.bootAutoStartEnabled.collectAsState()
    val blockedPackages by RuleRepository.blockedPackages.collectAsState()
    val logs by RuleRepository.logs.collectAsState()
    val customApps by RuleRepository.customApps.collectAsState()

    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) {
                notifEnabled = PermissionAuditor.isNotificationListenerEnabled(context)
                accessEnabled = PermissionAuditor.isAccessibilityServiceEnabled(context)
                overlayEnabled = PermissionAuditor.canDrawOverlays(context)
                writeSettingsEnabled = PermissionAuditor.canWriteSystemSettings(context)
                usageAccessEnabled = PermissionAuditor.hasUsageStatsPermission(context)
                batteryUnrestricted = PermissionAuditor.isIgnoringBatteryOptimizations(context)
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    LaunchedEffect(customApps) {
        auditedApps = withContext(Dispatchers.IO) {
            PermissionAuditor.scanInstalledApps(context, customApps)
        }
        isLoadingApps = false
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("AlertShield", fontWeight = FontWeight.Bold) },
                actions = {
                    if (selectedTab == 1) {
                        IconButton(onClick = { showAddDialog = true }) {
                            Icon(Icons.Default.Add, contentDescription = "Add package")
                        }
                    }
                    Switch(
                        checked = shieldEnabled,
                        onCheckedChange = { RuleRepository.setShieldEnabled(context, it) },
                        modifier = Modifier.padding(end = 12.dp)
                    )
                }
            )
        },
        bottomBar = {
            NavigationBar {
                NavigationBarItem(
                    selected = selectedTab == 0,
                    onClick = { selectedTab = 0 },
                    icon = { Icon(Icons.Default.Shield, contentDescription = null) },
                    label = { Text("Shield") }
                )
                NavigationBarItem(
                    selected = selectedTab == 1,
                    onClick = { selectedTab = 1 },
                    icon = { Icon(Icons.Default.Apps, contentDescription = null) },
                    label = { Text("Apps (${blockedPackages.size})") }
                )
                NavigationBarItem(
                    selected = selectedTab == 2,
                    onClick = { selectedTab = 2 },
                    icon = { Icon(Icons.Default.History, contentDescription = null) },
                    label = { Text("Logs (${logs.size})") }
                )
            }
        }
    ) { padding ->
        Box(modifier = Modifier.padding(padding).fillMaxSize()) {
            when (selectedTab) {
                0 -> ShieldDashboardTab(
                    shieldEnabled = shieldEnabled,
                    notifEnabled = notifEnabled,
                    accessEnabled = accessEnabled,
                    overlayEnabled = overlayEnabled,
                    writeSettingsEnabled = writeSettingsEnabled,
                    usageAccessEnabled = usageAccessEnabled,
                    batteryUnrestricted = batteryUnrestricted,
                    lockScreenEnabled = lockScreenEnabled,
                    antiSpyEnabled = antiSpyEnabled,
                    hideFromRecents = hideFromRecents,
                    standbyEnabled = standbyEnabled,
                    ipPreference = ipPreference,
                    highOsEnabled = highOsEnabled,
                    blockSmallPopups = blockSmallPopups,
                    escalateHome = escalateHome,
                    suppressAllHeadsUp = suppressAllHeadsUp,
                    bootAutoStart = bootAutoStart,
                    blockedPackages = blockedPackages,
                    logsCount = logs.size,
                    onEnableNotif = { PermissionAuditor.openNotificationListenerSettings(context) },
                    onEnableAccess = { PermissionAuditor.openAccessibilitySettings(context) },
                    onEnableOverlay = { PermissionAuditor.openOverlayPermissionSettings(context) },
                    onEnableWriteSettings = { PermissionAuditor.openWriteSettingsPermission(context) },
                    onEnableUsageAccess = { PermissionAuditor.openUsageStatsSettings(context) },
                    onEnableBatteryUnrestricted = { PermissionAuditor.openBatteryOptimizationSettings(context) },
                    onToggleLockScreen = { RuleRepository.setLockScreenLaunchEnabled(context, it) },
                    onToggleAntiSpy = { RuleRepository.setAntiSpyEnabled(context, it) },
                    onToggleHideRecents = { RuleRepository.setHideFromRecentsEnabled(context, it) },
                    onToggleStandby = {
                        RuleRepository.setStandbyEnabled(context, it)
                        if (it) {
                            AlertStandbyService.startStandby(context)
                        } else {
                            AlertStandbyService.stopStandby(context)
                        }
                    },
                    onSelectIpPreference = { RuleRepository.setIpPreference(context, it) },
                    onToggleHighOs = { RuleRepository.setHighOsEnforcementEnabled(context, it) },
                    onToggleBlockSmallPopups = { RuleRepository.setBlockSmallPopupsEnabled(context, it) },
                    onToggleEscalateHome = { RuleRepository.setEscalateHomeEnabled(context, it) },
                    onToggleSuppressAllHeadsUp = { RuleRepository.setSuppressAllHeadsUpEnabled(context, it) },
                    onToggleBootAutoStart = { RuleRepository.setBootAutoStartEnabled(context, it) }
                )
                1 -> AppAuditTab(
                    apps = auditedApps,
                    isLoading = isLoadingApps,
                    blockedPackages = blockedPackages,
                    onToggleBlock = { RuleRepository.togglePackageBlock(context, it) },
                    onOpenFsiSettings = { PermissionAuditor.openFullScreenIntentSettings(context, it) },
                    onOpenAppInfo = { PermissionAuditor.openAppInfo(context, it) },
                    onRemoveCustom = { RuleRepository.removeCustomApp(context, it) }
                )
                2 -> BlockedLogsTab(
                    logs = logs,
                    onClear = { RuleRepository.clearLogs(context) }
                )
            }
        }
    }

    if (showAddDialog) {
        AddPackageDialog(
            onDismiss = { showAddDialog = false },
            onAdd = { name, pkg ->
                RuleRepository.addCustomApp(
                    context,
                    CustomAppEntry(
                        packageName = pkg,
                        appName = name,
                        requestsFullScreenIntent = true,
                        requestsOverlay = true,
                        isSystemApp = true
                    ),
                    blockImmediately = true
                )
                showAddDialog = false
            }
        )
    }
}

@Composable
fun AddPackageDialog(
    onDismiss: () -> Unit,
    onAdd: (name: String, packageName: String) -> Unit
) {
    var name by remember { mutableStateOf("") }
    var pkg by remember { mutableStateOf("") }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Add App Package") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = name,
                    onValueChange = { name = it },
                    label = { Text("App name (e.g. Device Service)") },
                    singleLine = true
                )
                OutlinedTextField(
                    value = pkg,
                    onValueChange = { pkg = it },
                    label = { Text("Package (e.g. com.vendor.deviceservice)") },
                    singleLine = true
                )
            }
        },
        confirmButton = {
            TextButton(
                enabled = name.isNotBlank() && pkg.contains("."),
                onClick = { onAdd(name.trim(), pkg.trim()) }
            ) {
                Text("Add & Block")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel") }
        }
    )
}

@Composable
fun ShieldDashboardTab(
    shieldEnabled: Boolean,
    notifEnabled: Boolean,
    accessEnabled: Boolean,
    overlayEnabled: Boolean,
    writeSettingsEnabled: Boolean,
    usageAccessEnabled: Boolean,
    batteryUnrestricted: Boolean,
    lockScreenEnabled: Boolean,
    antiSpyEnabled: Boolean,
    hideFromRecents: Boolean,
    standbyEnabled: Boolean,
    ipPreference: String,
    highOsEnabled: Boolean,
    blockSmallPopups: Boolean,
    escalateHome: Boolean,
    suppressAllHeadsUp: Boolean,
    bootAutoStart: Boolean,
    blockedPackages: Set<String>,
    logsCount: Int,
    onEnableNotif: () -> Unit,
    onEnableAccess: () -> Unit,
    onEnableOverlay: () -> Unit,
    onEnableWriteSettings: () -> Unit,
    onEnableUsageAccess: () -> Unit,
    onEnableBatteryUnrestricted: () -> Unit,
    onToggleLockScreen: (Boolean) -> Unit,
    onToggleAntiSpy: (Boolean) -> Unit,
    onToggleHideRecents: (Boolean) -> Unit,
    onToggleStandby: (Boolean) -> Unit,
    onSelectIpPreference: (String) -> Unit,
    onToggleHighOs: (Boolean) -> Unit,
    onToggleBlockSmallPopups: (Boolean) -> Unit,
    onToggleEscalateHome: (Boolean) -> Unit,
    onToggleSuppressAllHeadsUp: (Boolean) -> Unit,
    onToggleBootAutoStart: (Boolean) -> Unit
) {
    val context = LocalContext.current
    val clipboard = androidx.compose.ui.platform.LocalClipboardManager.current
    var copiedAdb by remember { mutableStateOf(false) }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Card(
                colors = CardDefaults.cardColors(
                    containerColor = if (shieldEnabled && notifEnabled && accessEnabled)
                        MaterialTheme.colorScheme.primaryContainer
                    else
                        MaterialTheme.colorScheme.errorContainer
                ),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(
                        text = if (shieldEnabled && highOsEnabled) "High-OS Shield Active (120Hz)" else if (shieldEnabled) "Shield Active (120Hz Smooth)" else "Shield Paused",
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.Bold
                    )
                    Spacer(Modifier.height(4.dp))
                    Text("${blockedPackages.size} apps blocked • $logsCount alerts suppressed • ${if (standbyEnabled) "Standby on" else "Standby off"}")
                }
            }
        }

        item {
            Text(
                "High-OS Popup & Overlay Enforcement",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.SemiBold,
                modifier = Modifier.padding(top = 4.dp)
            )
        }
        item {
            PolicyToggleCard(
                title = "High-OS Enforcement Mode",
                description = "Actively blocks popups, overlays, dialogs, and high-priority alerts from every selected system app (300ms rapid response).",
                checked = highOsEnabled,
                onCheckedChange = onToggleHighOs
            )
        }
        item {
            PolicyToggleCard(
                title = "Block Small Popups & Dialogs (>=3%)",
                description = "Lowers overlay detection from 45% to 3% screen area and dismisses AlertDialog/PopupWindow overlays from selected system apps.",
                checked = blockSmallPopups,
                onCheckedChange = onToggleBlockSmallPopups
            )
        }
        item {
            PolicyToggleCard(
                title = "Escalate Persistent Popups to HOME",
                description = "If a selected system app re-opens a popup after BACK within 2.5s, escalates automatically to GLOBAL_ACTION_HOME.",
                checked = escalateHome,
                onCheckedChange = onToggleEscalateHome
            )
        }
        item {
            PolicyToggleCard(
                title = "Suppress All Alerts & Ongoing Snooze",
                description = "Cancels all heads-up/high-priority notifications from blocked apps and snoozes stubborn ongoing system alerts for 1 hour.",
                checked = suppressAllHeadsUp,
                onCheckedChange = onToggleSuppressAllHeadsUp
            )
        }
        item {
            ServicePermissionCard(
                title = "Unrestricted Battery (Doze Exempt)",
                description = "Exempts AlertShield from Android Doze and Samsung Deep Sleep so enforcement stays active continuously.",
                isEnabled = batteryUnrestricted,
                onClick = onEnableBatteryUnrestricted
            )
        }
        item {
            PolicyToggleCard(
                title = "Auto-Start on Boot & Update",
                description = "Automatically restarts AlertStandbyService after reboot or app update via BootRestartReceiver.",
                checked = bootAutoStart,
                onCheckedChange = onToggleBootAutoStart
            )
        }
        item {
            val adbScript = remember(blockedPackages) {
                PermissionAuditor.buildElevatedAdbCommands(context.packageName, blockedPackages)
            }
            OutlinedCard(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text("Optional Elevated ADB / Shizuku Commands", fontWeight = FontWeight.SemiBold)
                    Text(
                        "On non-rooted Android, apps cannot run privileged appops directly. Copy and run these via PC ADB or Shizuku for OS-level overlay/FSI lockdown on selected packages.",
                        style = MaterialTheme.typography.bodySmall
                    )
                    Spacer(Modifier.height(8.dp))
                    Text(
                        text = adbScript,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Spacer(Modifier.height(8.dp))
                    OutlinedButton(onClick = {
                        clipboard.setText(androidx.compose.ui.text.AnnotatedString(adbScript))
                        copiedAdb = true
                    }) {
                        Text(if (copiedAdb) "Copied Commands" else "Copy ADB Commands")
                    }
                }
            }
        }

        item {
            Text(
                "Standby & Background Enforcement",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.SemiBold,
                modifier = Modifier.padding(top = 4.dp)
            )
        }
        item {
            PolicyToggleCard(
                title = "Persistent Standby Foreground Service",
                description = "Keeps AlertStandbyService running with a wake lock, AlarmManager task-removed restart, and persistent notification.",
                checked = standbyEnabled,
                onCheckedChange = onToggleStandby
            )
        }

        item {
            Text(
                "Network IP Version Preference",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.SemiBold,
                modifier = Modifier.padding(top = 4.dp)
            )
        }
        item {
            OutlinedCard(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text("IP Protocol Routing & Filtering", fontWeight = FontWeight.SemiBold)
                    Text("Choose IP version preference for network auditing and socket rules.", style = MaterialTheme.typography.bodySmall)
                    Spacer(Modifier.height(12.dp))
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        FilterChip(
                            selected = ipPreference == "dual",
                            onClick = { onSelectIpPreference("dual") },
                            label = { Text("Dual-Stack") }
                        )
                        FilterChip(
                            selected = ipPreference == "ipv4",
                            onClick = { onSelectIpPreference("ipv4") },
                            label = { Text("IPv4 Only") }
                        )
                        FilterChip(
                            selected = ipPreference == "ipv6",
                            onClick = { onSelectIpPreference("ipv6") },
                            label = { Text("IPv6 Only") }
                        )
                    }
                }
            }
        }

        item {
            Text(
                "Required Guards",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.SemiBold,
                modifier = Modifier.padding(top = 4.dp)
            )
        }
        item {
            ServicePermissionCard(
                title = "Notification Guard",
                description = "Intercepts and cancels intrusive full-screen notifications.",
                isEnabled = notifEnabled,
                onClick = onEnableNotif
            )
        }
        item {
            ServicePermissionCard(
                title = "Screen & Overlay Guard",
                description = "Manages screen activity and dismisses fullscreen popups and overlay takeovers.",
                isEnabled = accessEnabled,
                onClick = onEnableAccess
            )
        }

        item {
            Text(
                "System Capabilities",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.SemiBold,
                modifier = Modifier.padding(top = 8.dp)
            )
        }
        item {
            ServicePermissionCard(
                title = "Display Over Other Apps",
                description = "Grants SYSTEM_ALERT_WINDOW so AlertShield can render protective controls over active apps.",
                isEnabled = overlayEnabled,
                onClick = onEnableOverlay
            )
        }
        item {
            ServicePermissionCard(
                title = "Modify System Settings",
                description = "Grants WRITE_SETTINGS so AlertShield can adjust supported display and timeout settings.",
                isEnabled = writeSettingsEnabled,
                onClick = onEnableWriteSettings
            )
        }
        item {
            ServicePermissionCard(
                title = "Screen Activity Control",
                description = "Grants Usage Access (PACKAGE_USAGE_STATS) to monitor and manage foreground screen activity.",
                isEnabled = usageAccessEnabled,
                onClick = onEnableUsageAccess
            )
        }

        item {
            Text(
                "Lock Screen & Privacy Protection",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.SemiBold,
                modifier = Modifier.padding(top = 8.dp)
            )
        }
        item {
            PolicyToggleCard(
                title = "Allow Launch on Lock Screen",
                description = "Enables showWhenLocked and turnScreenOn so AlertShield can open above the lock screen.",
                checked = lockScreenEnabled,
                onCheckedChange = onToggleLockScreen
            )
        }
        item {
            PolicyToggleCard(
                title = "Anti-Spy Activity Shield",
                description = "Applies FLAG_SECURE, HIDE_OVERLAY_WINDOWS (Android 12+), touch-obscured blocking, and disables cloud/device backups.",
                checked = antiSpyEnabled,
                onCheckedChange = onToggleAntiSpy
            )
        }
        item {
            PolicyToggleCard(
                title = "Hide from Recents",
                description = "Excludes AlertShield from the recent apps switcher and suppresses preview thumbnails.",
                checked = hideFromRecents,
                onCheckedChange = onToggleHideRecents
            )
        }
    }
}

@Composable
fun ServicePermissionCard(
    title: String,
    description: String,
    isEnabled: Boolean,
    onClick: () -> Unit
) {
    OutlinedCard(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.padding(16.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(
                imageVector = if (isEnabled) Icons.Default.CheckCircle else Icons.Default.Warning,
                contentDescription = null,
                tint = if (isEnabled) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.error
            )
            Spacer(Modifier.width(12.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(title, fontWeight = FontWeight.SemiBold)
                Text(description, style = MaterialTheme.typography.bodySmall)
            }
            Spacer(Modifier.width(8.dp))
            if (!isEnabled) {
                Button(onClick = onClick) { Text("Enable") }
            } else {
                Text("Active", color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Medium)
            }
        }
    }
}

@Composable
fun PolicyToggleCard(
    title: String,
    description: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit
) {
    OutlinedCard(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.padding(16.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(title, fontWeight = FontWeight.SemiBold)
                Text(description, style = MaterialTheme.typography.bodySmall)
            }
            Spacer(Modifier.width(12.dp))
            Switch(checked = checked, onCheckedChange = onCheckedChange)
        }
    }
}

@Composable
fun AppAuditTab(
    apps: List<AuditedApp>,
    isLoading: Boolean,
    blockedPackages: Set<String>,
    onToggleBlock: (String) -> Unit,
    onOpenFsiSettings: (String) -> Unit,
    onOpenAppInfo: (String) -> Unit,
    onRemoveCustom: (String) -> Unit
) {
    var query by remember { mutableStateOf("") }
    var activeFilter by remember { mutableStateOf("all") }
    var showUids by remember { mutableStateOf(true) }
    var sortByUid by remember { mutableStateOf(false) }

    val filtered = remember(apps, query, activeFilter, sortByUid) {
        val base = apps.filter { app ->
            val matchesFilter = when (activeFilter) {
                "system" -> app.isSystemApp
                "samsung" -> app.isSamsungApp
                "kernel" -> app.isKernelOrCore
                "flagged" -> !app.isKernelOrCore && (app.requestsFullScreenIntent || app.requestsOverlay)
                else -> true
            }
            val uidText = if (app.uid >= 0) "uid ${app.uid} ${app.uidLabel}" else ""
            val matchesQuery = query.isBlank() ||
                app.appName.contains(query, ignoreCase = true) ||
                app.packageName.contains(query, ignoreCase = true) ||
                uidText.contains(query, ignoreCase = true)
            matchesFilter && matchesQuery
        }
        if (sortByUid) {
            base.sortedWith(compareBy<AuditedApp> { if (it.uid >= 0) it.uid else 99999 }.thenBy { it.appName.lowercase() })
        } else {
            base
        }
    }

    Column(modifier = Modifier.fillMaxSize().padding(horizontal = 16.dp)) {
        OutlinedTextField(
            value = query,
            onValueChange = { query = it },
            label = { Text("Search app, Samsung, KG Agent, or UID") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp)
        )
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            FilterChip(
                selected = activeFilter == "all",
                onClick = { activeFilter = "all" },
                label = { Text("All (${apps.size})") }
            )
            FilterChip(
                selected = activeFilter == "system",
                onClick = { activeFilter = "system" },
                label = { Text("System") }
            )
            FilterChip(
                selected = activeFilter == "samsung",
                onClick = { activeFilter = "samsung" },
                label = { Text("Samsung") }
            )
            FilterChip(
                selected = activeFilter == "kernel",
                onClick = { activeFilter = "kernel" },
                label = { Text("Kernel/UIDs") }
            )
            FilterChip(
                selected = activeFilter == "flagged",
                onClick = { activeFilter = "flagged" },
                label = { Text("FSI / Overlay") }
            )
        }
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .horizontalScroll(rememberScrollState())
                .padding(bottom = 8.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            FilterChip(
                selected = showUids,
                onClick = { showUids = !showUids },
                label = { Text(if (showUids) "UIDs Shown" else "Show UIDs") }
            )
            FilterChip(
                selected = sortByUid,
                onClick = { sortByUid = !sortByUid },
                label = { Text("Sort by UID") }
            )
        }
        if (isLoading) {
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator()
            }
        } else {
            LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                items(filtered, key = { it.packageName }) { app ->
                    val isBlocked = app.packageName in blockedPackages
                    ElevatedCard(modifier = Modifier.fillMaxWidth()) {
                        Column(modifier = Modifier.padding(12.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(app.appName, fontWeight = FontWeight.SemiBold)
                                    Text(
                                        app.packageName,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                    if (showUids) {
                                        val uidDisplay = if (app.uid >= 0) "UID ${app.uid} • ${app.uidLabel}" else "UID auto • ${app.uidLabel}"
                                        val tag = when {
                                            app.isKernelOrCore -> " • Kernel/OS"
                                            app.isSamsungApp -> " • Samsung"
                                            app.isSystemApp -> " • System"
                                            else -> ""
                                        }
                                        Text(
                                            uidDisplay + tag,
                                            style = MaterialTheme.typography.labelSmall,
                                            color = MaterialTheme.colorScheme.primary
                                        )
                                    }
                                }
                                val isProtected = app.packageName in RuleRepository.protectedPackages
                                if (app.isCustom) {
                                    IconButton(onClick = { onRemoveCustom(app.packageName) }) {
                                        Icon(Icons.Default.Delete, contentDescription = "Remove app")
                                    }
                                }
                                if (app.isKernelOrCore) {
                                    Text(
                                        "Read-only",
                                        style = MaterialTheme.typography.labelMedium,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                } else if (isProtected) {
                                    Text(
                                        "Protected",
                                        style = MaterialTheme.typography.labelMedium,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                } else {
                                    Switch(
                                        checked = isBlocked,
                                        onCheckedChange = { onToggleBlock(app.packageName) }
                                    )
                                }
                            }
                            if (!app.isKernelOrCore && (app.requestsFullScreenIntent || app.requestsOverlay)) {
                                Spacer(Modifier.height(8.dp))
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    if (app.requestsFullScreenIntent) {
                                        AssistChip(
                                            onClick = { onOpenFsiSettings(app.packageName) },
                                            label = { Text("FSI Settings") },
                                            trailingIcon = { Icon(Icons.Default.OpenInNew, null, Modifier.size(16.dp)) }
                                        )
                                    }
                                    if (app.requestsOverlay) {
                                        AssistChip(
                                            onClick = { onOpenAppInfo(app.packageName) },
                                            label = { Text("Overlay Settings") },
                                            trailingIcon = { Icon(Icons.Default.OpenInNew, null, Modifier.size(16.dp)) }
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun BlockedLogsTab(logs: List<BlockedEvent>, onClear: () -> Unit) {
    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text("Suppressed Alerts", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            if (logs.isNotEmpty()) {
                TextButton(onClick = onClear) { Text("Clear") }
            }
        }
        Spacer(Modifier.height(8.dp))
        if (logs.isEmpty()) {
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Text("No fullscreen alerts blocked yet.")
            }
        } else {
            LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                items(logs) { log ->
                    OutlinedCard(modifier = Modifier.fillMaxWidth()) {
                        Column(modifier = Modifier.padding(12.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Text(log.appName, fontWeight = FontWeight.SemiBold)
                                Text(log.formattedTime(), style = MaterialTheme.typography.bodySmall)
                            }
                            Text(log.type, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
                            Text(log.detail, style = MaterialTheme.typography.bodySmall)
                        }
                    }
                }
            }
        }
    }
}