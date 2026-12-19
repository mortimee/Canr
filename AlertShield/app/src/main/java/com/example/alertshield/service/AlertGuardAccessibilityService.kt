package com.example.alertshield.service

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
}