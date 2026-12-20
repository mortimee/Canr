import { AndroidFileEntry } from '../types';

export const ANDROID_PROJECT_FILES: AndroidFileEntry[] = [
  {
    path: "README.md",
    language: "md",
    content: `# AlertShield (Android Native Project v1.1)

AlertShield is a Jetpack Compose Android utility that audits apps requesting full-screen intent (\`USE_FULL_SCREEN_INTENT\`) and overlay (\`SYSTEM_ALERT_WINDOW\`) permissions, intercepts intrusive full-screen notifications, manages screen activity, dismisses overlay/fullscreen takeovers from blocked packages, and logs suppressed alerts locally.

\`Device Service\` (\`com.android.deviceservice\`) is included in the audit list and blocked by default. You can also add any OEM-specific package name from the **Apps** tab using the **+** button.

## Capabilities in v1.1
- **Manage & control screen activity**: \`AlertGuardAccessibilityService\` (with \`canPerformGestures\` and expanded window inspection), \`PACKAGE_USAGE_STATS\`, \`REORDER_TASKS\`, and \`WAKE_LOCK\`.
- **Display on top of other apps**: \`SYSTEM_ALERT_WINDOW\` permission check and direct link to Special App Access.
- **Change system settings**: \`WRITE_SETTINGS\` permission check, direct Settings launcher, and screen timeout helper.
- **Launch on lock screen**: \`showWhenLocked\`, \`turnScreenOn\`, \`showOnLockScreen\`, \`USE_FULL_SCREEN_INTENT\`, and \`DISABLE_KEYGUARD\`, controlled by a persisted toggle.
- **Anti-Spy Activity Shield**: \`FLAG_SECURE\`, \`HIDE_OVERLAY_WINDOWS\` (Android 12+), \`filterTouchesWhenObscured\`, \`setRecentsScreenshotEnabled(false)\` (Android 13+), optional \`excludeFromRecents\`, \`allowBackup="false"\`, \`data_extraction_rules.xml\` excluding cloud/device backups, and overlay dismissal when AlertShield is in the foreground.

> **Platform note:** On non-rooted Android devices, standard apps cannot kernel-block privileged system/OS services from OS-level telemetry. AlertShield applies every enforceable Android privacy and anti-inspection control to protect its own activities, screens, and local data.

## Option 1: Build APK in Android Studio (Recommended)
1. Extract \`AlertShield-Android.zip\`.
2. Open the \`AlertShield\` folder in **Android Studio** (Ladybug or newer).
3. Wait for Gradle Sync to finish (Gradle 8.9, AGP 8.7.3, JDK 17).
4. Go to **Build → Rebuild Project**, then **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
5. Install the generated APK from \`app/build/outputs/apk/debug/app-debug.apk\`.

## Option 2: Build APK with GitHub Actions (No Local Android Studio)
1. Create a new GitHub repository and upload the extracted \`AlertShield\` folder.
2. Push to \`main\`. The included workflow (\`.github/workflows/build-apk.yml\`) installs JDK 17, Gradle 8.9, and the Android SDK automatically.
3. Open the **Actions** tab on GitHub, click the finished **Build AlertShield APK** run, and download **AlertShield-debug-apk**.

## Option 3: Build from Terminal
\`\`\`bash
gradle assembleDebug
\`\`\`
(Requires JDK 17, Android SDK 35, and Gradle 8.9 installed locally.)

## Post-Install Setup on Your Phone
1. Open **AlertShield**.
2. Tap **Enable** on **Notification Guard** and grant notification access.
3. Tap **Enable** on **Screen & Overlay Guard** and turn on **AlertShield Screen Guard** in Accessibility settings.
4. Grant **Display Over Other Apps**, **Modify System Settings**, and **Screen Activity Control (Usage Access)** as needed from the **Shield** tab.
5. On Android 13+, if Accessibility is restricted for sideloaded APKs: open **Settings → Apps → AlertShield → ⋮ (top right) → Allow restricted settings**, then enable the guard.
`,
  },
  {
    path: ".github/workflows/build-apk.yml",
    language: "yaml",
    content: `name: Build AlertShield APK

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'

      - name: Install System Gradle
        run: |
          sudo apt-get update
          sudo apt-get install -y gradle

      - name: Configure Android SDK 35
        run: |
          if [ ! -d "AlertShield" ]; then
            echo "Error: AlertShield folder not found in repository root."
            ls -la
            exit 1
          fi
          SDK_DIR="\${ANDROID_HOME:-/usr/local/lib/android/sdk}"
          echo "ANDROID_HOME=$SDK_DIR" >> "$GITHUB_ENV"
          echo "ANDROID_SDK_ROOT=$SDK_DIR" >> "$GITHUB_ENV"
          echo "sdk.dir=$SDK_DIR" > AlertShield/local.properties
          SDKMANAGER="$SDK_DIR/cmdline-tools/latest/bin/sdkmanager"
          if [ ! -x "$SDKMANAGER" ]; then
            mkdir -p "$SDK_DIR/cmdline-tools"
            curl -fsSL https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip -o /tmp/cmdtools.zip
            unzip -q /tmp/cmdtools.zip -d /tmp/cmdtools
            rm -rf "$SDK_DIR/cmdline-tools/latest"
            mv /tmp/cmdtools/cmdline-tools "$SDK_DIR/cmdline-tools/latest"
            rm -rf /tmp/cmdtools /tmp/cmdtools.zip
          fi
          set +o pipefail
          yes | "$SDKMANAGER" --licenses > /dev/null
          set -o pipefail
          "$SDKMANAGER" "platform-tools" "platforms;android-35" "build-tools;35.0.0"

      - name: Build Debug APK with Gradle Wrapper
        working-directory: AlertShield
        run: |
          if [ ! -f "gradlew" ]; then
            gradle wrapper --gradle-version 8.9
          fi
          chmod +x gradlew
          ./gradlew assembleDebug --no-daemon --stacktrace

      - name: Upload Debug APK
        uses: actions/upload-artifact@v4
        with:
          name: AlertShield-debug-apk
          path: AlertShield/app/build/outputs/apk/debug/app-debug.apk
          if-no-files-found: error
`,
  },
  {
    path: "settings.gradle.kts",
    language: "gradle",
    content: `pluginManagement {
    repositories {
        google {
            content {
                includeGroupByRegex("com\\\\.android.*")
                includeGroupByRegex("com\\\\.google.*")
                includeGroupByRegex("androidx.*")
            }
        }
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "AlertShield"
include(":app")`,
  },
  {
    path: "gradle.properties",
    language: "properties",
    content: `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true`,
  },
  {
    path: "gradle/wrapper/gradle-wrapper.properties",
    language: "properties",
    content: `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-8.9-bin.zip
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists`,
  },
  {
    path: "build.gradle.kts",
    language: "gradle",
    content: `plugins {
    id("com.android.application") version "8.7.3" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.0.21" apply false
}`,
  },
  {
    path: "app/build.gradle.kts",
    language: "gradle",
    content: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "com.example.alertshield"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.example.alertshield"
        minSdk = 26
        targetSdk = 35
        versionCode = 2
        versionName = "1.1"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.8.7")
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation(platform("androidx.compose:compose-bom:2024.12.01"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
}`,
  },
  {
    path: "app/proguard-rules.pro",
    language: "text",
    content: `# Add project-specific ProGuard rules here.
`,
  },
  {
    path: "app/src/main/AndroidManifest.xml",
    language: "xml",
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">

    <!-- Package discovery for permission auditing -->
    <uses-permission
        android:name="android.permission.QUERY_ALL_PACKAGES"
        tools:ignore="QueryAllPackagesPermission" />

    <!-- Manage and control screen activity -->
    <uses-permission
        android:name="android.permission.PACKAGE_USAGE_STATS"
        tools:ignore="ProtectedPermissions" />
    <uses-permission android:name="android.permission.REORDER_TASKS" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />

    <!-- Standby and background enforcement service -->
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_SPECIAL_USE" />

    <!-- Display on top of other apps -->
    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />

    <!-- Change system settings (user must grant in Special App Access) -->
    <uses-permission
        android:name="android.permission.WRITE_SETTINGS"
        tools:ignore="ProtectedPermissions" />

    <!-- Allow launching on lock screen & waking display -->
    <uses-permission android:name="android.permission.USE_FULL_SCREEN_INTENT" />
    <uses-permission android:name="android.permission.DISABLE_KEYGUARD" />

    <!-- Privacy hardening: hide non-system overlay windows drawn over AlertShield (Android 12+) -->
    <uses-permission android:name="android.permission.HIDE_OVERLAY_WINDOWS" />

    <application
        android:allowBackup="false"
        android:dataExtractionRules="@xml/data_extraction_rules"
        android:fullBackupContent="false"
        android:icon="@mipmap/ic_launcher"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@style/Theme.AlertShield">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTop"
            android:showOnLockScreen="true"
            android:showWhenLocked="true"
            android:turnScreenOn="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <service
            android:name=".service.AlertStandbyService"
            android:enabled="true"
            android:exported="false"
            android:foregroundServiceType="specialUse" />

        <service
            android:name=".service.AlertNotificationInterceptor"
            android:exported="true"
            android:label="AlertShield Notification Guard"
            android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE">
            <intent-filter>
                <action android:name="android.service.notification.NotificationListenerService" />
            </intent-filter>
        </service>

        <service
            android:name=".service.AlertGuardAccessibilityService"
            android:exported="true"
            android:label="AlertShield Screen Guard"
            android:permission="android.permission.BIND_ACCESSIBILITY_SERVICE">
            <intent-filter>
                <action android:name="android.accessibilityservice.AccessibilityService" />
            </intent-filter>
            <meta-data
                android:name="android.accessibilityservice"
                android:resource="@xml/accessibility_service_config" />
        </service>
    </application>
</manifest>`,
  },
  {
    path: "app/src/main/res/values/strings.xml",
    language: "xml",
    content: `<resources>
    <string name="app_name">AlertShield</string>
    <string name="accessibility_service_description">Manages screen activity, dismisses unwanted fullscreen popups and overlay alerts, and defends AlertShield windows from intrusive overlays.</string>
</resources>`,
  },
  {
    path: "app/src/main/res/values/colors.xml",
    language: "xml",
    content: `<resources>
    <color name="shield_teal">#0F766E</color>
    <color name="shield_teal_dark">#115E59</color>
    <color name="shield_surface">#FFFFFF</color>
</resources>`,
  },
  {
    path: "app/src/main/res/values/themes.xml",
    language: "xml",
    content: `<resources>
    <style name="Theme.AlertShield" parent="android:Theme.Material.Light.NoActionBar">
        <item name="android:statusBarColor">@color/shield_teal</item>
    </style>
</resources>`,
  },
  {
    path: "app/src/main/res/xml/accessibility_service_config.xml",
    language: "xml",
    content: `<?xml version="1.0" encoding="utf-8"?>
<accessibility-service xmlns:android="http://schemas.android.com/apk/res/android"
    android:accessibilityEventTypes="typeWindowStateChanged|typeWindowsChanged|typeWindowContentChanged"
    android:accessibilityFeedbackType="feedbackGeneric"
    android:accessibilityFlags="flagRetrieveInteractiveWindows|flagReportViewIds|flagIncludeNotImportantViews"
    android:canPerformGestures="true"
    android:canRetrieveWindowContent="true"
    android:description="@string/accessibility_service_description"
    android:notificationTimeout="100" />`,
  },
  {
    path: "app/src/main/res/xml/data_extraction_rules.xml",
    language: "xml",
    content: `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
    <cloud-backup>
        <exclude domain="root" />
        <exclude domain="file" />
        <exclude domain="database" />
        <exclude domain="sharedpref" />
        <exclude domain="external" />
    </cloud-backup>
    <device-transfer>
        <exclude domain="root" />
        <exclude domain="file" />
        <exclude domain="database" />
        <exclude domain="sharedpref" />
        <exclude domain="external" />
    </device-transfer>
</data-extraction-rules>
`,
  },
  {
    path: "app/src/main/res/drawable/ic_launcher_background.xml",
    language: "xml",
    content: `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="#0F766E"
        android:pathData="M0,0h108v108h-108z" />
</vector>`,
  },
  {
    path: "app/src/main/res/drawable/ic_launcher_foreground.xml",
    language: "xml",
    content: `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="#FFFFFF"
        android:pathData="M54,24L31,34v18c0,15.6 9.8,30.2 23,34 13.2,-3.8 23,-18.4 23,-34V34L54,24zM50,65l-10,-10 3.5,-3.5L50,58l14.5,-14.5L68,47 50,65z" />
</vector>`,
  },
  {
    path: "app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml",
    language: "xml",
    content: `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>`,
  },
  {
    path: "app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml",
    language: "xml",
    content: `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>`,
  },
  {
    path: "app/src/main/java/com/example/alertshield/data/RuleRepository.kt",
    language: "kotlin",
    content: `package com.example.alertshield.data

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

    fun togglePackageBlock(context: Context, packageName: String) {
        init(context)
        if (packageName in protectedPackages || packageName == context.packageName) return
        val updated = _blockedPackages.value.toMutableSet()
        if (packageName in updated) updated.remove(packageName) else updated.add(packageName)
        _blockedPackages.value = updated
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit().putStringSet(KEY_BLOCKED_PACKAGES, updated).apply()
    }

    fun addCustomApp(context: Context, entry: CustomAppEntry, blockImmediately: Boolean = true) {
        init(context)
        if (entry.packageName in protectedPackages || entry.packageName == context.packageName) return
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
}`,
  },
  {
    path: "app/src/main/java/com/example/alertshield/util/PermissionAuditor.kt",
    language: "kotlin",
    content: `package com.example.alertshield.util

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
}`,
  },
  {
    path: "app/src/main/java/com/example/alertshield/service/AlertStandbyService.kt",
    language: "kotlin",
    content: `package com.example.alertshield.service

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import com.example.alertshield.MainActivity
import com.example.alertshield.data.RuleRepository

class AlertStandbyService : Service() {
    private var wakeLock: PowerManager.WakeLock? = null

    companion object {
        private const val CHANNEL_ID = "alert_shield_standby_channel"
        private const val NOTIF_ID = 1001

        fun startStandby(context: android.content.Context) {
            val intent = Intent(context, AlertStandbyService::class.java)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }
    }

    override fun onCreate() {
        super.onCreate()
        RuleRepository.init(this)
        acquireWakeLock()
        startForeground(NOTIF_ID, createNotification())
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        return START_STICKY
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun acquireWakeLock() {
        try {
            val powerManager = getSystemService(POWER_SERVICE) as? PowerManager
            wakeLock = powerManager?.newWakeLock(
                PowerManager.PARTIAL_WAKE_LOCK,
                "AlertShield::StandbyWakeLock"
            ).apply {
                this?.acquire(12 * 60 * 60 * 1000L)
            }
        } catch (_: Exception) {}
    }

    private fun createNotification(): Notification {
        val channelId = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            createNotificationChannel()
        } else {
            ""
        }

        val pendingIntent = PendingIntent.getActivity(
            this,
            0,
            Intent(this, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_SINGLE_TOP
            },
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        return NotificationCompat.Builder(this, channelId)
            .setContentTitle("AlertShield Standby Active")
            .setContentText("Enforcing background guard, anti-spy, 120Hz render, and IP policy without interruption.")
            .setSmallIcon(android.R.drawable.ic_menu_shield)
            .setContentIntent(pendingIntent)
            .setOngoing(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .build()
    }

    private fun createNotificationChannel(): String {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "AlertShield Standby & Background Enforcer",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Keeps AlertShield running in standby and prevents enforcement removal."
            }
            val manager = getSystemService(NotificationManager::class.java)
            manager?.createNotificationChannel(channel)
        }
        return CHANNEL_ID
    }

    override fun onDestroy() {
        try {
            wakeLock?.release()
        } catch (_: Exception) {}
        super.onDestroy()
    }
}
`,
  },
  {
    path: "app/src/main/java/com/example/alertshield/service/AlertNotificationInterceptor.kt",
    language: "kotlin",
    content: `package com.example.alertshield.service

import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import com.example.alertshield.data.BlockedEvent
import com.example.alertshield.data.RuleRepository
import com.example.alertshield.util.PermissionAuditor

class AlertNotificationInterceptor : NotificationListenerService() {
    override fun onCreate() {
        super.onCreate()
        RuleRepository.init(this)
    }

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        sbn ?: return
        val pkg = sbn.packageName ?: return
        if (!RuleRepository.isPackageBlocked(this, pkg)) return

        val notification = sbn.notification ?: return
        if (notification.fullScreenIntent != null) {
            cancelNotification(sbn.key)
            val title = notification.extras?.getCharSequence("android.title")?.toString()
                ?: "Hidden full-screen alert"
            RuleRepository.logBlockedEvent(
                this,
                BlockedEvent(
                    packageName = pkg,
                    appName = PermissionAuditor.getAppName(this, pkg),
                    type = "Full-Screen Notification",
                    detail = title
                )
            )
        }
    }
}`,
  },
  {
    path: "app/src/main/java/com/example/alertshield/service/AlertGuardAccessibilityService.kt",
    language: "kotlin",
    content: `package com.example.alertshield.service

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Rect
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityWindowInfo
import com.example.alertshield.data.BlockedEvent
import com.example.alertshield.data.RuleRepository
import com.example.alertshield.util.PermissionAuditor

class AlertGuardAccessibilityService : AccessibilityService() {
    private var lastForegroundPackage: String? = null
    private var lastDismissTime: Long = 0L
    private var defaultLauncherPackage: String? = null

    override fun onServiceConnected() {
        super.onServiceConnected()
        RuleRepository.init(this)
        defaultLauncherPackage = resolveDefaultLauncher()
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        event ?: return
        if (!RuleRepository.isShieldEnabled.value) return

        when (event.eventType) {
            AccessibilityEvent.TYPE_WINDOWS_CHANGED,
            AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED -> inspectOverlayWindows()
            AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED -> {
                val pkg = event.packageName?.toString() ?: return
                handleWindowStateChanged(pkg)
            }
        }
    }

    private fun inspectOverlayWindows() {
        val metrics = resources.displayMetrics
        val screenArea = metrics.widthPixels.toLong() * metrics.heightPixels.toLong()
        val protectSelf = RuleRepository.antiSpyEnabled.value && lastForegroundPackage == packageName

        for (win in windows) {
            if (win.type != AccessibilityWindowInfo.TYPE_SYSTEM) continue
            val rootPkg = win.root?.packageName?.toString() ?: continue
            if (rootPkg == packageName || rootPkg in RuleRepository.protectedPackages) continue

            val rect = Rect()
            win.getBoundsInScreen(rect)
            val winArea = rect.width().toLong() * rect.height().toLong()

            if (protectSelf && winArea >= screenArea * 0.05) {
                dismissTakeover(
                    rootPkg,
                    "Activity Spy Attempt",
                    "Dismissed overlay drawn over AlertShield"
                )
                return
            }

            if (RuleRepository.isPackageBlocked(this, rootPkg) && winArea >= screenArea * 0.45) {
                dismissTakeover(rootPkg, "Fullscreen Overlay", "Dismissed floating overlay window")
                return
            }
        }
    }

    private fun handleWindowStateChanged(pkg: String) {
        if (pkg == "com.android.systemui") return
        if (pkg == packageName) {
            lastForegroundPackage = pkg
            return
        }
        if (RuleRepository.isPackageBlocked(this, pkg)) {
            val launchedByUserFromHome = lastForegroundPackage == defaultLauncherPackage
            val alreadyInThisApp = lastForegroundPackage == pkg
            if (!launchedByUserFromHome && !alreadyInThisApp && lastForegroundPackage != null) {
                val metrics = resources.displayMetrics
                val isFullscreen = windows.any { win ->
                    val rect = Rect()
                    win.getBoundsInScreen(rect)
                    rect.width() >= metrics.widthPixels * 0.85 &&
                        rect.height() >= metrics.heightPixels * 0.75
                }
                if (isFullscreen) {
                    dismissTakeover(pkg, "Screen Takeover", "Blocked sudden fullscreen activity")
                    return
                }
            }
        }
        lastForegroundPackage = pkg
    }

    private fun dismissTakeover(pkg: String, type: String, detail: String) {
        val now = System.currentTimeMillis()
        if (now - lastDismissTime < 600) return
        lastDismissTime = now
        performGlobalAction(GLOBAL_ACTION_BACK)
        RuleRepository.logBlockedEvent(
            this,
            BlockedEvent(
                packageName = pkg,
                appName = PermissionAuditor.getAppName(this, pkg),
                type = type,
                detail = detail
            )
        )
    }

    private fun resolveDefaultLauncher(): String? {
        val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
        val resolveInfo = packageManager.resolveActivity(intent, PackageManager.MATCH_DEFAULT_ONLY)
        return resolveInfo?.activityInfo?.packageName
    }

    override fun onInterrupt() {}
}`,
  },
  {
    path: "app/src/main/java/com/example/alertshield/MainActivity.kt",
    language: "kotlin",
    content: `package com.example.alertshield

import android.app.ActivityManager
import android.content.Context
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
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
                }
            }

            MaterialTheme {
                AlertShieldApp()
            }
        }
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
    var auditedApps by remember { mutableStateOf<List<AuditedApp>>(emptyList()) }
    var isLoadingApps by remember { mutableStateOf(true) }
    var showAddDialog by remember { mutableStateOf(false) }

    val shieldEnabled by RuleRepository.isShieldEnabled.collectAsState()
    val lockScreenEnabled by RuleRepository.lockScreenLaunchEnabled.collectAsState()
    val antiSpyEnabled by RuleRepository.antiSpyEnabled.collectAsState()
    val hideFromRecents by RuleRepository.hideFromRecentsEnabled.collectAsState()
    val standbyEnabled by RuleRepository.standbyEnabled.collectAsState()
    val ipPreference by RuleRepository.ipPreference.collectAsState()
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
                    label = { Text("Apps (\${blockedPackages.size})") }
                )
                NavigationBarItem(
                    selected = selectedTab == 2,
                    onClick = { selectedTab = 2 },
                    icon = { Icon(Icons.Default.History, contentDescription = null) },
                    label = { Text("Logs (\${logs.size})") }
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
                    lockScreenEnabled = lockScreenEnabled,
                    antiSpyEnabled = antiSpyEnabled,
                    hideFromRecents = hideFromRecents,
                    standbyEnabled = standbyEnabled,
                    ipPreference = ipPreference,
                    blockedCount = blockedPackages.size,
                    logsCount = logs.size,
                    onEnableNotif = { PermissionAuditor.openNotificationListenerSettings(context) },
                    onEnableAccess = { PermissionAuditor.openAccessibilitySettings(context) },
                    onEnableOverlay = { PermissionAuditor.openOverlayPermissionSettings(context) },
                    onEnableWriteSettings = { PermissionAuditor.openWriteSettingsPermission(context) },
                    onEnableUsageAccess = { PermissionAuditor.openUsageStatsSettings(context) },
                    onToggleLockScreen = { RuleRepository.setLockScreenLaunchEnabled(context, it) },
                    onToggleAntiSpy = { RuleRepository.setAntiSpyEnabled(context, it) },
                    onToggleHideRecents = { RuleRepository.setHideFromRecentsEnabled(context, it) },
                    onToggleStandby = {
                        RuleRepository.setStandbyEnabled(context, it)
                        if (it) AlertStandbyService.startStandby(context)
                    },
                    onSelectIpPreference = { RuleRepository.setIpPreference(context, it) }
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
    lockScreenEnabled: Boolean,
    antiSpyEnabled: Boolean,
    hideFromRecents: Boolean,
    standbyEnabled: Boolean,
    ipPreference: String,
    blockedCount: Int,
    logsCount: Int,
    onEnableNotif: () -> Unit,
    onEnableAccess: () -> Unit,
    onEnableOverlay: () -> Unit,
    onEnableWriteSettings: () -> Unit,
    onEnableUsageAccess: () -> Unit,
    onToggleLockScreen: (Boolean) -> Unit,
    onToggleAntiSpy: (Boolean) -> Unit,
    onToggleHideRecents: (Boolean) -> Unit,
    onToggleStandby: (Boolean) -> Unit,
    onSelectIpPreference: (String) -> Unit
) {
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
                        text = if (shieldEnabled) "Shield Active (120Hz Smooth)" else "Shield Paused",
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.Bold
                    )
                    Spacer(Modifier.height(4.dp))
                    Text("$blockedCount apps blocked • $logsCount alerts suppressed • Standby active")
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
                description = "Keeps AlertStandbyService running with a wake lock and persistent notification so enforcement is never dropped when minimized in the background.",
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
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        FilterChip(
                            selected = ipPreference == "dual",
                            onClick = { onSelectIpPreference("dual") },
                            label = { Text("Dual-Stack (IPv4+IPv6)") }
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
}`,
  },
];

export function buildGeneratorScript(): string {
  const dirs = Array.from(
    new Set(
      ANDROID_PROJECT_FILES.map((file) => {
        const parts = file.path.split('/');
        parts.pop();
        return parts.join('/');
      }).filter(Boolean),
    ),
  );

  const mkdirLines = dirs
    .map((dir) => `mkdir -p "$PROJECT_DIR/${dir}"`)
    .join('\n');

  const fileBlocks = ANDROID_PROJECT_FILES.map(
    (file) => `
cat << 'EOF' > "$PROJECT_DIR/${file.path}"
${file.content}
EOF`,
  ).join('\n');

  return `#!/usr/bin/env bash
set -e

PROJECT_DIR="AlertShield"

${mkdirLines}
${fileBlocks}

echo "AlertShield Android Studio project generated in ./$PROJECT_DIR"
`;
}
