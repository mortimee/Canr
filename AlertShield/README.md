# AlertShield (Android Native Project v1.2)

AlertShield is a Jetpack Compose Android utility that audits all installed apps (including all system apps and updated system apps), intercepts intrusive full-screen notifications, keeps background enforcement running in standby, requests 120Hz display refresh rate, lets you customize IPv4/IPv6 preferences, and logs suppressed alerts locally.

`Device Service` (`com.android.deviceservice`) is included in the audit list and blocked by default. You can also add any OEM-specific package name from the **Apps** tab using the **+** button.

## Capabilities in v1.2
- **Standby & Background Enforcement**: `AlertStandbyService` foreground service (`FOREGROUND_SERVICE_SPECIAL_USE`, `android:stopWithTask="false"`, `PARTIAL_WAKE_LOCK`, `START_STICKY`) with dedicated status bar icon (`ic_stat_shield`) and `POST_NOTIFICATIONS`.
- **120Hz High Refresh Rate**: Requests highest supported display mode (`preferredDisplayModeId` on Android 11+, `preferredRefreshRate = 120f` fallback) in `onCreate()` and `onAttachedToWindow()`.
- **IPv4 / IPv6 Preferences**: Persisted Dual-Stack, IPv4 Only, and IPv6 Only choices via `RuleRepository.ipPreference` with scrollable `FilterChip` controls.
- **All System Apps Listed**: `PermissionAuditor.scanInstalledApps()` includes all system apps and updated system apps while keeping core protected packages (System UI, Phone, Clock, Telecom) safely marked as **Protected**.
- **Anti-Spy & Lock-Screen Controls**: `FLAG_SECURE`, `HIDE_OVERLAY_WINDOWS` (Android 12+), obscured-touch blocking, `data_extraction_rules.xml`, `showWhenLocked`, `turnScreenOn`, `SYSTEM_ALERT_WINDOW`, `WRITE_SETTINGS`, and `PACKAGE_USAGE_STATS`.

## Build Debug APK with GitHub Actions (Recommended)
1. Sync/push this repository to GitHub.
2. Open the **Actions** tab on GitHub and click **Build AlertShield APK** (or run it manually via **Run workflow**).
3. The workflow installs JDK 17, Android SDK 35 (`platform-tools`, `platforms;android-35`, `build-tools;35.0.0`), writes `local.properties`, sets up Gradle 8.9, and builds `app-debug.apk`.
4. Download the **AlertShield-debug-apk** artifact from the finished workflow run.

## Build APK in Android Studio
1. Extract `AlertShield-Android.zip` and open the `AlertShield` folder in **Android Studio** (Ladybug or newer).
2. Wait for Gradle Sync (Gradle 8.9, AGP 8.7.3, JDK 17).
3. Select **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
4. Find the APK at `app/build/outputs/apk/debug/app-debug.apk`.
