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
    private var lastDismissPackage: String? = null
    private var lastDismissPackageTime: Long = 0L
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
                val cls = event.className?.toString().orEmpty()
                handleWindowStateChanged(pkg, cls)
            }
            AccessibilityEvent.TYPE_NOTIFICATION_STATE_CHANGED -> {
                if (!RuleRepository.highOsEnforcementEnabled.value) return
                val pkg = event.packageName?.toString() ?: return
                if (RuleRepository.isPackageBlocked(this, pkg)) {
                    inspectOverlayWindows()
                }
            }
        }
    }

    private fun inspectOverlayWindows() {
        val metrics = resources.displayMetrics
        val screenArea = (metrics.widthPixels.toLong() * metrics.heightPixels.toLong()).coerceAtLeast(1L)
        val highOs = RuleRepository.highOsEnforcementEnabled.value
        val blockSmallPopups = RuleRepository.blockSmallPopupsEnabled.value
        val protectSelf = RuleRepository.antiSpyEnabled.value && lastForegroundPackage == packageName
        val blockedOverlayRatio = if (highOs && blockSmallPopups) 0.03 else 0.45

        for (win in windows) {
            val isSystemOverlay = win.type == AccessibilityWindowInfo.TYPE_SYSTEM
            val isPopupAppWindow = highOs && blockSmallPopups &&
                win.type == AccessibilityWindowInfo.TYPE_APPLICATION
            if (!isSystemOverlay && !isPopupAppWindow) continue

            val rootPkg = win.root?.packageName?.toString() ?: continue
            if (rootPkg == packageName || rootPkg in RuleRepository.protectedPackages) continue
            if (RuleRepository.isReadOnlyKernelPackage(rootPkg)) continue

            val rect = Rect()
            win.getBoundsInScreen(rect)
            val winArea = rect.width().toLong() * rect.height().toLong()
            val ratio = winArea.toDouble() / screenArea.toDouble()

            if (isSystemOverlay && protectSelf && ratio >= 0.05) {
                dismissTakeover(
                    rootPkg,
                    "Activity Spy Attempt",
                    "Dismissed overlay drawn over AlertShield"
                )
                return
            }

            if (RuleRepository.isPackageBlocked(this, rootPkg)) {
                val looksLikePopupOverlay = isSystemOverlay && ratio >= blockedOverlayRatio
                val looksLikePopupDialog = isPopupAppWindow &&
                    rootPkg != defaultLauncherPackage &&
                    ratio in 0.03..0.92 &&
                    lastForegroundPackage != rootPkg

                if (looksLikePopupOverlay || looksLikePopupDialog) {
                    val label = if (isSystemOverlay && ratio < 0.45) {
                        "System Popup Overlay"
                    } else if (looksLikePopupDialog) {
                        "System Dialog Popup"
                    } else {
                        "Fullscreen Overlay"
                    }
                    dismissTakeover(
                        rootPkg,
                        label,
                        if (highOs) "High-OS guard dismissed overlay/popup (${(ratio * 100).toInt()}% screen)"
                        else "Dismissed floating overlay window"
                    )
                    return
                }
            }
        }
    }

    private fun handleWindowStateChanged(pkg: String, className: String) {
        if (pkg == "com.android.systemui") return
        if (pkg == packageName) {
            lastForegroundPackage = pkg
            return
        }
        if (RuleRepository.isPackageBlocked(this, pkg)) {
            val highOs = RuleRepository.highOsEnforcementEnabled.value
            val isPopupClass = className.contains("Dialog", ignoreCase = true) ||
                className.contains("Popup", ignoreCase = true) ||
                className.contains("AlertDialog", ignoreCase = true) ||
                className.contains("Overlay", ignoreCase = true)

            if (highOs && RuleRepository.blockSmallPopupsEnabled.value && isPopupClass) {
                dismissTakeover(pkg, "System Dialog Popup", "Dismissed popup window ($className)")
                return
            }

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
                if (isFullscreen || highOs) {
                    dismissTakeover(
                        pkg,
                        "Screen Takeover",
                        if (highOs) "High-OS guard blocked unexpected launch"
                        else "Blocked sudden fullscreen activity"
                    )
                    return
                }
            }
        }
        lastForegroundPackage = pkg
    }

    private fun dismissTakeover(pkg: String, type: String, detail: String) {
        val now = System.currentTimeMillis()
        val highOs = RuleRepository.highOsEnforcementEnabled.value
        val cooldownMs = if (highOs) 300L else 600L
        if (now - lastDismissTime < cooldownMs) return
        lastDismissTime = now

        val repeatedQuickly = pkg == lastDismissPackage && (now - lastDismissPackageTime) in 300L..2500L
        val escalateToHome = highOs && RuleRepository.escalateHomeEnabled.value && repeatedQuickly
        lastDismissPackage = pkg
        lastDismissPackageTime = now

        if (escalateToHome) {
            performGlobalAction(GLOBAL_ACTION_HOME)
        } else {
            performGlobalAction(GLOBAL_ACTION_BACK)
        }

        RuleRepository.logBlockedEvent(
            this,
            BlockedEvent(
                packageName = pkg,
                appName = PermissionAuditor.getAppName(this, pkg),
                type = if (escalateToHome) "Persistent Popup -> Home" else type,
                detail = if (escalateToHome) "Escalated to HOME after persistent popup: $detail" else detail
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