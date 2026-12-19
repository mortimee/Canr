package com.example.alertshield.service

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
}