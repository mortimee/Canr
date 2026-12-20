package com.example.alertshield.service

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.example.alertshield.data.RuleRepository

class BootRestartReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        val action = intent?.action ?: return
        if (
            action == Intent.ACTION_BOOT_COMPLETED ||
            action == Intent.ACTION_LOCKED_BOOT_COMPLETED ||
            action == Intent.ACTION_MY_PACKAGE_REPLACED
        ) {
            RuleRepository.init(context)
            if (RuleRepository.standbyEnabled.value && RuleRepository.bootAutoStartEnabled.value) {
                AlertStandbyService.startStandby(context)
            }
        }
    }
}
