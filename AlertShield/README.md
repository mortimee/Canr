# AlertShield (Android Native Project v1.1)

AlertShield is a Jetpack Compose Android utility that audits apps requesting full-screen intent (`USE_FULL_SCREEN_INTENT`) and overlay (`SYSTEM_ALERT_WINDOW`) permissions, intercepts intrusive full-screen notifications, manages screen activity, dismisses overlay/fullscreen takeovers from blocked packages, and logs suppressed alerts locally.

`Device Service` (`com.android.deviceservice`) is included in the audit list and blocked by default. You can also add any OEM-specific package name from the **Apps** tab using the **+** button.

## Capabilities in v1.1
- **Manage & control screen activity**: `AlertGuardAccessibilityService` (with `canPerformGestures` and expanded window inspection), `PACKAGE_USAGE_STATS`, `REORDER_TASKS`, and `WAKE_LOCK`.
- **Display on top of other apps**: `SYSTEM_ALERT_WINDOW` permission check and direct link to Special App Access.
- **Change system settings**: `WRITE_SETTINGS` permission check, direct Settings launcher, and screen timeout helper.
- **Launch on lock screen**: `showWhenLocked`, `turnScreenOn`, `showOnLockScreen`, `USE_FULL_SCREEN_INTENT`, and `DISABLE_KEYGUARD`, controlled by a persisted toggle.
- **Anti-Spy Activity Shield**: `FLAG_SECURE`, `HIDE_OVERLAY_WINDOWS` (Android 12+), `filterTouchesWhenObscured`, `setRecentsScreenshotEnabled(false)` (Android 13+), optional `excludeFromRecents`, `allowBackup="false"`, `data_extraction_rules.xml` excluding cloud/device backups, and overlay dismissal when AlertShield is in the foreground.

> **Platform note:** On non-rooted Android devices, standard apps cannot kernel-block privileged system/OS services from OS-level telemetry. AlertShield applies every enforceable Android privacy and anti-inspection control to protect its own activities, screens, and local data.

## Option 1: Build APK in Android Studio (Recommended)
1. Extract `AlertShield-Android.zip`.
2. Open the `AlertShield` folder in **Android Studio** (Ladybug or newer).
3. Wait for Gradle Sync to finish (Gradle 8.9, AGP 8.7.3, JDK 17).
4. Go to **Build → Rebuild Project**, then **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
5. Install the generated APK from `app/build/outputs/apk/debug/app-debug.apk`.

## Option 2: Build APK with GitHub Actions (No Local Android Studio)
1. Create a new GitHub repository and upload the extracted `AlertShield` folder.
2. Push to `main`. The included workflow (`.github/workflows/build-apk.yml`) installs JDK 17, Gradle 8.9, and the Android SDK automatically.
3. Open the **Actions** tab on GitHub, click the finished **Build AlertShield APK** run, and download **AlertShield-debug-apk**.

## Option 3: Build from Terminal
```bash
gradle assembleDebug
```
(Requires JDK 17, Android SDK 35, and Gradle 8.9 installed locally.)

## Post-Install Setup on Your Phone
1. Open **AlertShield**.
2. Tap **Enable** on **Notification Guard** and grant notification access.
3. Tap **Enable** on **Screen & Overlay Guard** and turn on **AlertShield Screen Guard** in Accessibility settings.
4. Grant **Display Over Other Apps**, **Modify System Settings**, and **Screen Activity Control (Usage Access)** as needed from the **Shield** tab.
5. On Android 13+, if Accessibility is restricted for sideloaded APKs: open **Settings → Apps → AlertShield → ⋮ (top right) → Allow restricted settings**, then enable the guard.
