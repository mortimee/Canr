# AlertShield (Android Native Project)

AlertShield is a Jetpack Compose Android utility that audits apps requesting full-screen intent (`USE_FULL_SCREEN_INTENT`) and overlay (`SYSTEM_ALERT_WINDOW`) permissions, intercepts intrusive full-screen notifications, dismisses overlay/fullscreen takeovers from blocked packages, and logs suppressed alerts locally.

`Device Service` (`com.android.deviceservice`) is included in the audit list and blocked by default. You can also add any OEM-specific package name from the **Apps** tab using the **+** button.

## Option 1: Build APK in Android Studio (Recommended)
1. Extract `AlertShield-Android.zip`.
2. Open the `AlertShield` folder in **Android Studio** (Ladybug or newer).
3. Wait for Gradle Sync to finish (Gradle 8.9, AGP 8.7.3, JDK 17).
4. Go to **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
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
4. On Android 13+, if Accessibility is restricted for sideloaded APKs: open **Settings → Apps → AlertShield → ⋮ (top right) → Allow restricted settings**, then enable the guard.
