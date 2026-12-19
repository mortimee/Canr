package com.example.alertshield

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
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
import com.example.alertshield.util.AuditedApp
import com.example.alertshield.util.PermissionAuditor
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        RuleRepository.init(this)
        setContent {
            MaterialTheme {
                AlertShieldApp()
            }
        }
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
    var auditedApps by remember { mutableStateOf<List<AuditedApp>>(emptyList()) }
    var isLoadingApps by remember { mutableStateOf(true) }
    var showAddDialog by remember { mutableStateOf(false) }

    val shieldEnabled by RuleRepository.isShieldEnabled.collectAsState()
    val blockedPackages by RuleRepository.blockedPackages.collectAsState()
    val logs by RuleRepository.logs.collectAsState()
    val customApps by RuleRepository.customApps.collectAsState()

    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) {
                notifEnabled = PermissionAuditor.isNotificationListenerEnabled(context)
                accessEnabled = PermissionAuditor.isAccessibilityServiceEnabled(context)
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
                    blockedCount = blockedPackages.size,
                    logsCount = logs.size,
                    onEnableNotif = { PermissionAuditor.openNotificationListenerSettings(context) },
                    onEnableAccess = { PermissionAuditor.openAccessibilitySettings(context) }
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
    blockedCount: Int,
    logsCount: Int,
    onEnableNotif: () -> Unit,
    onEnableAccess: () -> Unit
) {
    Column(
        modifier = Modifier.fillMaxSize().padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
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
                    text = if (shieldEnabled) "Shield Active" else "Shield Paused",
                    style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.Bold
                )
                Spacer(Modifier.height(4.dp))
                Text("$blockedCount apps blocked • $logsCount alerts suppressed")
            }
        }

        Text("Required Guards", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)

        ServicePermissionCard(
            title = "Notification Guard",
            description = "Intercepts and cancels intrusive full-screen notifications.",
            isEnabled = notifEnabled,
            onClick = onEnableNotif
        )
        ServicePermissionCard(
            title = "Screen & Overlay Guard",
            description = "Detects and dismisses fullscreen popups and overlay takeovers.",
            isEnabled = accessEnabled,
            onClick = onEnableAccess
        )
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
            if (!isEnabled) {
                Button(onClick = onClick) { Text("Enable") }
            } else {
                Text("Active", color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Medium)
            }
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
    var onlyFlagged by remember { mutableStateOf(true) }
    val filtered = remember(apps, query, onlyFlagged) {
        apps.filter { app ->
            val matchesQuery = query.isBlank() ||
                app.appName.contains(query, ignoreCase = true) ||
                app.packageName.contains(query, ignoreCase = true)
            val matchesFlag = !onlyFlagged || app.requestsFullScreenIntent || app.requestsOverlay
            matchesQuery && matchesFlag
        }
    }

    Column(modifier = Modifier.fillMaxSize().padding(horizontal = 16.dp)) {
        OutlinedTextField(
            value = query,
            onValueChange = { query = it },
            label = { Text("Search apps") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp)
        )
        Row(verticalAlignment = Alignment.CenterVertically) {
            FilterChip(
                selected = onlyFlagged,
                onClick = { onlyFlagged = !onlyFlagged },
                label = { Text("Only FSI / Overlay Capable") }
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
                                }
                                if (app.isCustom) {
                                    IconButton(onClick = { onRemoveCustom(app.packageName) }) {
                                        Icon(Icons.Default.Delete, contentDescription = "Remove app")
                                    }
                                }
                                Switch(
                                    checked = isBlocked,
                                    onCheckedChange = { onToggleBlock(app.packageName) }
                                )
                            }
                            if (app.requestsFullScreenIntent || app.requestsOverlay) {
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