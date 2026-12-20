package com.example.alertshield.service

import android.app.Notification
import android.os.Build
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
        val highOs = RuleRepository.highOsEnforcementEnabled.value
        val suppressAll = highOs && RuleRepository.suppressAllHeadsUpEnabled.value
        val hasFsi = notification.fullScreenIntent != null
        val isHighPriority = notification.priority >= Notification.PRIORITY_HIGH
        val title = notification.extras?.getCharSequence(Notification.EXTRA_TITLE)?.toString()
            ?: "System popup alert"

        if (hasFsi || suppressAll || isHighPriority) {
            var actionLabel = when {
                hasFsi -> "Full-Screen Notification"
                isHighPriority -> "High-Priority Popup Cancelled"
                else -> "System Alert Suppressed"
            }

            if (sbn.isOngoing && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && suppressAll) {
                try {
                    snoozeNotification(sbn.key, 3_600_000L)
                    actionLabel = "Ongoing Alert Snoozed (1h)"
                } catch (_: Exception) {
                    cancelNotification(sbn.key)
                }
            } else {
                try {
                    cancelNotification(sbn.key)
                } catch (_: Exception) {
                }
            }

            RuleRepository.logBlockedEvent(
                this,
                BlockedEvent(
                    packageName = pkg,
                    appName = PermissionAuditor.getAppName(this, pkg),
                    type = actionLabel,
                    detail = title
                )
            )
        }
    }
}