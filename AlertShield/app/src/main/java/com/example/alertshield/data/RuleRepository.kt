package com.example.alertshield.data

import android.content.Context
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

data class BlockedEvent(
    val packageName: String,
    val appName: String,
    val type: String,
    val detail: String,
    val timestamp: Long = System.currentTimeMillis()
) {
    fun formattedTime(): String {
        val sdf = SimpleDateFormat("HH:mm:ss", Locale.getDefault())
        return sdf.format(Date(timestamp))
    }
}

data class CustomAppEntry(
    val packageName: String,
    val appName: String,
    val requestsFullScreenIntent: Boolean = true,
    val requestsOverlay: Boolean = true,
    val isSystemApp: Boolean = false
)

object RuleRepository {
    private const val PREFS_NAME = "alert_shield_prefs"
    private const val KEY_SHIELD_ENABLED = "shield_enabled"
    private const val KEY_LOCK_SCREEN_LAUNCH = "lock_screen_launch_enabled"
    private const val KEY_ANTI_SPY_ENABLED = "anti_spy_enabled"
    private const val KEY_HIDE_RECENTS_ENABLED = "hide_recents_enabled"
    private const val KEY_STANDBY_ENABLED = "standby_enabled"
    private const val KEY_IP_PREFERENCE = "ip_preference"
    private const val KEY_HIGH_OS_ENFORCEMENT = "high_os_enforcement_enabled"
    private const val KEY_BLOCK_SMALL_POPUPS = "block_small_popups_enabled"
    private const val KEY_ESCALATE_HOME = "escalate_home_enabled"
    private const val KEY_SUPPRESS_ALL_HEADSUP = "suppress_all_headsup_enabled"
    private const val KEY_BOOT_AUTO_START = "boot_auto_start_enabled"
    private const val KEY_BLOCKED_PACKAGES = "blocked_packages"
    private const val KEY_LOGS = "blocked_logs"
    private const val KEY_CUSTOM_APPS = "custom_apps"

    val protectedPackages = setOf(
        "com.android.systemui",
        "com.android.phone",
        "com.android.server.telecom",
        "com.google.android.dialer",
        "com.samsung.android.dialer",
        "com.android.deskclock",
        "com.google.android.deskclock",
        "com.sec.android.app.clockpackage"
    )

    private val defaultBlockedPackages = setOf(
        "com.android.deviceservice"
    )

    private val _isShieldEnabled = MutableStateFlow(true)
    val isShieldEnabled: StateFlow<Boolean> = _isShieldEnabled.asStateFlow()

    private val _lockScreenLaunchEnabled = MutableStateFlow(true)
    val lockScreenLaunchEnabled: StateFlow<Boolean> = _lockScreenLaunchEnabled.asStateFlow()

    private val _antiSpyEnabled = MutableStateFlow(true)
    val antiSpyEnabled: StateFlow<Boolean> = _antiSpyEnabled.asStateFlow()

    private val _hideFromRecentsEnabled = MutableStateFlow(true)
    val hideFromRecentsEnabled: StateFlow<Boolean> = _hideFromRecentsEnabled.asStateFlow()

    private val _standbyEnabled = MutableStateFlow(true)
    val standbyEnabled: StateFlow<Boolean> = _standbyEnabled.asStateFlow()

    private val _ipPreference = MutableStateFlow("dual")
    val ipPreference: StateFlow<String> = _ipPreference.asStateFlow()

    private val _highOsEnforcementEnabled = MutableStateFlow(true)
    val highOsEnforcementEnabled: StateFlow<Boolean> = _highOsEnforcementEnabled.asStateFlow()

    private val _blockSmallPopupsEnabled = MutableStateFlow(true)
    val blockSmallPopupsEnabled: StateFlow<Boolean> = _blockSmallPopupsEnabled.asStateFlow()

    private val _escalateHomeEnabled = MutableStateFlow(true)
    val escalateHomeEnabled: StateFlow<Boolean> = _escalateHomeEnabled.asStateFlow()

    private val _suppressAllHeadsUpEnabled = MutableStateFlow(true)
    val suppressAllHeadsUpEnabled: StateFlow<Boolean> = _suppressAllHeadsUpEnabled.asStateFlow()

    private val _bootAutoStartEnabled = MutableStateFlow(true)
    val bootAutoStartEnabled: StateFlow<Boolean> = _bootAutoStartEnabled.asStateFlow()

    private val _blockedPackages = MutableStateFlow<Set<String>>(emptySet())
    val blockedPackages: StateFlow<Set<String>> = _blockedPackages.asStateFlow()

    private val _logs = MutableStateFlow<List<BlockedEvent>>(emptyList())
    val logs: StateFlow<List<BlockedEvent>> = _logs.asStateFlow()

    private val _customApps = MutableStateFlow<List<CustomAppEntry>>(emptyList())
    val customApps: StateFlow<List<CustomAppEntry>> = _customApps.asStateFlow()

    @Volatile
    private var initialized = false

    fun init(context: Context) {
        if (initialized) return
        val prefs = context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        _isShieldEnabled.value = prefs.getBoolean(KEY_SHIELD_ENABLED, true)
        _lockScreenLaunchEnabled.value = prefs.getBoolean(KEY_LOCK_SCREEN_LAUNCH, true)
        _antiSpyEnabled.value = prefs.getBoolean(KEY_ANTI_SPY_ENABLED, true)
        _hideFromRecentsEnabled.value = prefs.getBoolean(KEY_HIDE_RECENTS_ENABLED, true)
        _standbyEnabled.value = prefs.getBoolean(KEY_STANDBY_ENABLED, true)
        _ipPreference.value = prefs.getString(KEY_IP_PREFERENCE, "dual") ?: "dual"
        _highOsEnforcementEnabled.value = prefs.getBoolean(KEY_HIGH_OS_ENFORCEMENT, true)
        _blockSmallPopupsEnabled.value = prefs.getBoolean(KEY_BLOCK_SMALL_POPUPS, true)
        _escalateHomeEnabled.value = prefs.getBoolean(KEY_ESCALATE_HOME, true)
        _suppressAllHeadsUpEnabled.value = prefs.getBoolean(KEY_SUPPRESS_ALL_HEADSUP, true)
        _bootAutoStartEnabled.value = prefs.getBoolean(KEY_BOOT_AUTO_START, true)
        _blockedPackages.value =
            prefs.getStringSet(KEY_BLOCKED_PACKAGES, defaultBlockedPackages)?.toSet()
                ?: defaultBlockedPackages
        _logs.value = parseLogs(prefs.getString(KEY_LOGS, "[]") ?: "[]")
        _customApps.value = parseCustomApps(prefs.getString(KEY_CUSTOM_APPS, "[]") ?: "[]")
        initialized = true
    }

    fun setShieldEnabled(context: Context, enabled: Boolean) {
        init(context)
        _isShieldEnabled.value = enabled
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit().putBoolean(KEY_SHIELD_ENABLED, enabled).apply()
    }

    fun setLockScreenLaunchEnabled(context: Context, enabled: Boolean) {
        init(context)
        _lockScreenLaunchEnabled.value = enabled
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit().putBoolean(KEY_LOCK_SCREEN_LAUNCH, enabled).apply()
    }

    fun setAntiSpyEnabled(context: Context, enabled: Boolean) {
        init(context)
        _antiSpyEnabled.value = enabled
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit().putBoolean(KEY_ANTI_SPY_ENABLED, enabled).apply()
    }

    fun setHideFromRecentsEnabled(context: Context, enabled: Boolean) {
        init(context)
        _hideFromRecentsEnabled.value = enabled
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit().putBoolean(KEY_HIDE_RECENTS_ENABLED, enabled).apply()
    }

    fun setStandbyEnabled(context: Context, enabled: Boolean) {
        init(context)
        _standbyEnabled.value = enabled
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit().putBoolean(KEY_STANDBY_ENABLED, enabled).apply()
    }

    fun setIpPreference(context: Context, preference: String) {
        init(context)
        _ipPreference.value = preference
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit().putString(KEY_IP_PREFERENCE, preference).apply()
    }

    fun setHighOsEnforcementEnabled(context: Context, enabled: Boolean) {
        init(context)
        _highOsEnforcementEnabled.value = enabled
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit().putBoolean(KEY_HIGH_OS_ENFORCEMENT, enabled).apply()
    }

    fun setBlockSmallPopupsEnabled(context: Context, enabled: Boolean) {
        init(context)
        _blockSmallPopupsEnabled.value = enabled
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit().putBoolean(KEY_BLOCK_SMALL_POPUPS, enabled).apply()
    }

    fun setEscalateHomeEnabled(context: Context, enabled: Boolean) {
        init(context)
        _escalateHomeEnabled.value = enabled
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit().putBoolean(KEY_ESCALATE_HOME, enabled).apply()
    }

    fun setSuppressAllHeadsUpEnabled(context: Context, enabled: Boolean) {
        init(context)
        _suppressAllHeadsUpEnabled.value = enabled
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit().putBoolean(KEY_SUPPRESS_ALL_HEADSUP, enabled).apply()
    }

    fun setBootAutoStartEnabled(context: Context, enabled: Boolean) {
        init(context)
        _bootAutoStartEnabled.value = enabled
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit().putBoolean(KEY_BOOT_AUTO_START, enabled).apply()
    }

    fun isReadOnlyKernelPackage(packageName: String): Boolean {
        return packageName.startsWith("kernel:")
    }

    fun togglePackageBlock(context: Context, packageName: String) {
        init(context)
        if (packageName in protectedPackages || isReadOnlyKernelPackage(packageName) || packageName == context.packageName) return
        val updated = _blockedPackages.value.toMutableSet()
        if (packageName in updated) updated.remove(packageName) else updated.add(packageName)
        _blockedPackages.value = updated
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit().putStringSet(KEY_BLOCKED_PACKAGES, updated).apply()
    }

    fun addCustomApp(context: Context, entry: CustomAppEntry, blockImmediately: Boolean = true) {
        init(context)
        if (entry.packageName in protectedPackages || isReadOnlyKernelPackage(entry.packageName) || entry.packageName == context.packageName) return
        val updatedCustom = (_customApps.value.filterNot { it.packageName == entry.packageName } + entry)
        _customApps.value = updatedCustom
        val prefs = context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val array = JSONArray()
        updatedCustom.forEach { item ->
            array.put(JSONObject().apply {
                put("pkg", item.packageName)
                put("app", item.appName)
                put("fsi", item.requestsFullScreenIntent)
                put("overlay", item.requestsOverlay)
                put("system", item.isSystemApp)
            })
        }
        val editor = prefs.edit().putString(KEY_CUSTOM_APPS, array.toString())
        if (blockImmediately) {
            val updatedBlocked = _blockedPackages.value + entry.packageName
            _blockedPackages.value = updatedBlocked
            editor.putStringSet(KEY_BLOCKED_PACKAGES, updatedBlocked)
        }
        editor.apply()
    }

    fun removeCustomApp(context: Context, packageName: String) {
        init(context)
        val updatedCustom = _customApps.value.filterNot { it.packageName == packageName }
        _customApps.value = updatedCustom
        val updatedBlocked = _blockedPackages.value - packageName
        _blockedPackages.value = updatedBlocked
        val array = JSONArray()
        updatedCustom.forEach { item ->
            array.put(JSONObject().apply {
                put("pkg", item.packageName)
                put("app", item.appName)
                put("fsi", item.requestsFullScreenIntent)
                put("overlay", item.requestsOverlay)
                put("system", item.isSystemApp)
            })
        }
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_CUSTOM_APPS, array.toString())
            .putStringSet(KEY_BLOCKED_PACKAGES, updatedBlocked)
            .apply()
    }

    fun isPackageBlocked(context: Context, packageName: String): Boolean {
        init(context)
        return _isShieldEnabled.value &&
            packageName !in protectedPackages &&
            !isReadOnlyKernelPackage(packageName) &&
            packageName != context.packageName &&
            packageName in _blockedPackages.value
    }

    fun logBlockedEvent(context: Context, event: BlockedEvent) {
        init(context)
        val updated = (listOf(event) + _logs.value).take(100)
        _logs.value = updated
        val array = JSONArray()
        updated.forEach { item ->
            array.put(JSONObject().apply {
                put("pkg", item.packageName)
                put("app", item.appName)
                put("type", item.type)
                put("detail", item.detail)
                put("ts", item.timestamp)
            })
        }
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit().putString(KEY_LOGS, array.toString()).apply()
    }

    fun clearLogs(context: Context) {
        init(context)
        _logs.value = emptyList()
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit().putString(KEY_LOGS, "[]").apply()
    }

    private fun parseLogs(json: String): List<BlockedEvent> {
        return try {
            val array = JSONArray(json)
            (0 until array.length()).map { i ->
                val obj = array.getJSONObject(i)
                BlockedEvent(
                    packageName = obj.optString("pkg"),
                    appName = obj.optString("app"),
                    type = obj.optString("type"),
                    detail = obj.optString("detail"),
                    timestamp = obj.optLong("ts")
                )
            }
        } catch (_: Exception) {
            emptyList()
        }
    }

    private fun parseCustomApps(json: String): List<CustomAppEntry> {
        return try {
            val array = JSONArray(json)
            (0 until array.length()).map { i ->
                val obj = array.getJSONObject(i)
                CustomAppEntry(
                    packageName = obj.optString("pkg"),
                    appName = obj.optString("app"),
                    requestsFullScreenIntent = obj.optBoolean("fsi", true),
                    requestsOverlay = obj.optBoolean("overlay", true),
                    isSystemApp = obj.optBoolean("system", false)
                )
            }
        } catch (_: Exception) {
            emptyList()
        }
    }
}