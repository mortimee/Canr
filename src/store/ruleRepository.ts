import {
  DEFAULT_APPS,
  isProtectedPackage,
  SELF_PACKAGE_NAME,
} from '../data/appsCatalog';
import {
  AlertType,
  AuditedApp,
  BlockedEvent,
  PersistedShieldState,
  SimulationResult,
} from '../types';

const STORAGE_KEY = 'alert_shield_state_v1';
const MAX_LOGS = 100;

export function getDefaultState(): PersistedShieldState {
  const now = Date.now();
  return {
    shieldEnabled: true,
    notifGuardEnabled: true,
    accessGuardEnabled: true,
    overlayPermissionEnabled: true,
    writeSettingsEnabled: false,
    usageAccessEnabled: true,
    lockScreenLaunchEnabled: true,
    antiSpyEnabled: true,
    hideFromRecentsEnabled: true,
    standbyEnabled: true,
    highOsEnforcementEnabled: true,
    blockSmallPopupsEnabled: true,
    escalateHomeEnabled: true,
    suppressAllHeadsUpEnabled: true,
    bootAutoStartEnabled: true,
    batteryUnrestrictedEnabled: true,
    ipPreference: 'dual',
    blockedPackages: ['com.android.deviceservice', 'com.flashdeals.alerts'],
    logs: [
      {
        id: 'seed-1',
        packageName: 'com.android.deviceservice',
        appName: 'Device Service',
        type: 'Full-Screen Notification',
        detail: 'System check prompt suppressed',
        timestamp: now - 1000 * 60 * 14,
      },
      {
        id: 'seed-2',
        packageName: 'com.flashdeals.alerts',
        appName: 'FlashDeals Offers',
        type: 'Fullscreen Overlay',
        detail: 'Dismissed floating overlay window',
        timestamp: now - 1000 * 60 * 48,
      },
    ],
    customApps: [],
    permissionOverrides: {},
  };
}

export function loadShieldState(): PersistedShieldState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw) as Partial<PersistedShieldState>;
    const defaults = getDefaultState();
    return {
      shieldEnabled:
        typeof parsed.shieldEnabled === 'boolean'
          ? parsed.shieldEnabled
          : defaults.shieldEnabled,
      notifGuardEnabled:
        typeof parsed.notifGuardEnabled === 'boolean'
          ? parsed.notifGuardEnabled
          : defaults.notifGuardEnabled,
      accessGuardEnabled:
        typeof parsed.accessGuardEnabled === 'boolean'
          ? parsed.accessGuardEnabled
          : defaults.accessGuardEnabled,
      overlayPermissionEnabled:
        typeof parsed.overlayPermissionEnabled === 'boolean'
          ? parsed.overlayPermissionEnabled
          : defaults.overlayPermissionEnabled,
      writeSettingsEnabled:
        typeof parsed.writeSettingsEnabled === 'boolean'
          ? parsed.writeSettingsEnabled
          : defaults.writeSettingsEnabled,
      usageAccessEnabled:
        typeof parsed.usageAccessEnabled === 'boolean'
          ? parsed.usageAccessEnabled
          : defaults.usageAccessEnabled,
      lockScreenLaunchEnabled:
        typeof parsed.lockScreenLaunchEnabled === 'boolean'
          ? parsed.lockScreenLaunchEnabled
          : defaults.lockScreenLaunchEnabled,
      antiSpyEnabled:
        typeof parsed.antiSpyEnabled === 'boolean'
          ? parsed.antiSpyEnabled
          : defaults.antiSpyEnabled,
      hideFromRecentsEnabled:
        typeof parsed.hideFromRecentsEnabled === 'boolean'
          ? parsed.hideFromRecentsEnabled
          : defaults.hideFromRecentsEnabled,
      standbyEnabled:
        typeof parsed.standbyEnabled === 'boolean'
          ? parsed.standbyEnabled
          : defaults.standbyEnabled,
      highOsEnforcementEnabled:
        typeof parsed.highOsEnforcementEnabled === 'boolean'
          ? parsed.highOsEnforcementEnabled
          : defaults.highOsEnforcementEnabled,
      blockSmallPopupsEnabled:
        typeof parsed.blockSmallPopupsEnabled === 'boolean'
          ? parsed.blockSmallPopupsEnabled
          : defaults.blockSmallPopupsEnabled,
      escalateHomeEnabled:
        typeof parsed.escalateHomeEnabled === 'boolean'
          ? parsed.escalateHomeEnabled
          : defaults.escalateHomeEnabled,
      suppressAllHeadsUpEnabled:
        typeof parsed.suppressAllHeadsUpEnabled === 'boolean'
          ? parsed.suppressAllHeadsUpEnabled
          : defaults.suppressAllHeadsUpEnabled,
      bootAutoStartEnabled:
        typeof parsed.bootAutoStartEnabled === 'boolean'
          ? parsed.bootAutoStartEnabled
          : defaults.bootAutoStartEnabled,
      batteryUnrestrictedEnabled:
        typeof parsed.batteryUnrestrictedEnabled === 'boolean'
          ? parsed.batteryUnrestrictedEnabled
          : defaults.batteryUnrestrictedEnabled,
      ipPreference:
        parsed.ipPreference === 'ipv4' || parsed.ipPreference === 'ipv6' || parsed.ipPreference === 'dual'
          ? parsed.ipPreference
          : defaults.ipPreference,
      blockedPackages: Array.isArray(parsed.blockedPackages)
        ? parsed.blockedPackages.filter(
            (pkg) => typeof pkg === 'string' && !isProtectedPackage(pkg),
          )
        : defaults.blockedPackages,
      logs: Array.isArray(parsed.logs)
        ? parsed.logs.slice(0, MAX_LOGS)
        : defaults.logs,
      customApps: Array.isArray(parsed.customApps)
        ? parsed.customApps
        : defaults.customApps,
      permissionOverrides:
        parsed.permissionOverrides && typeof parsed.permissionOverrides === 'object'
          ? parsed.permissionOverrides
          : {},
    };
  } catch {
    return getDefaultState();
  }
}

export function saveShieldState(state: PersistedShieldState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

export function getAllApps(customApps: AuditedApp[]): AuditedApp[] {
  const existing = new Map<string, AuditedApp>();
  for (const app of DEFAULT_APPS) {
    existing.set(app.packageName, app);
  }
  for (const app of customApps) {
    if (!existing.has(app.packageName) && app.packageName !== SELF_PACKAGE_NAME) {
      existing.set(app.packageName, app);
    }
  }
  return Array.from(existing.values());
}

export function createBlockedEvent(
  app: AuditedApp,
  type: AlertType,
  detail: string,
): BlockedEvent {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    packageName: app.packageName,
    appName: app.appName,
    type,
    detail: detail.trim() || defaultDetailForType(type),
    timestamp: Date.now(),
  };
}

export function defaultDetailForType(type: AlertType): string {
  switch (type) {
    case 'Full-Screen Notification':
      return 'Hidden full-screen alert';
    case 'Fullscreen Overlay':
      return 'Dismissed floating overlay window';
    case 'System Popup / Dialog':
      return 'Dismissed system dialog/popup overlay (≥3% screen)';
    case 'Screen Takeover':
      return 'Blocked sudden fullscreen activity';
    case 'Activity Spy Attempt':
      return 'Dismissed overlay drawn over AlertShield';
  }
}

export function evaluateSimulatedAlert(params: {
  state: PersistedShieldState;
  app: AuditedApp;
  type: AlertType;
  detail: string;
  fromLauncher: boolean;
}): SimulationResult {
  const { state, app, type, detail, fromLauncher } = params;
  const normalizedDetail = detail.trim() || defaultDetailForType(type);
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const timestamp = Date.now();

  if (isProtectedPackage(app.packageName)) {
    return {
      id,
      app,
      type,
      detail: normalizedDetail,
      fromLauncher,
      intercepted: false,
      reason: `${app.appName} is a protected system package and is always allowed to display critical alerts.`,
      actionHint: 'protected',
      timestamp,
    };
  }

  if (!state.shieldEnabled) {
    return {
      id,
      app,
      type,
      detail: normalizedDetail,
      fromLauncher,
      intercepted: false,
      reason: 'Master Shield is paused, so AlertShield allowed this alert through.',
      actionHint: 'enable-shield',
      timestamp,
    };
  }

  if (!state.standbyEnabled) {
    return {
      id,
      app,
      type,
      detail: normalizedDetail,
      fromLauncher,
      intercepted: false,
      reason: 'Standby Foreground Service is disabled, allowing alerts when backgrounded.',
      actionHint: 'enable-standby',
      timestamp,
    };
  }

  if (type === 'Activity Spy Attempt') {
    if (!state.antiSpyEnabled) {
      return {
        id,
        app,
        type,
        detail: normalizedDetail,
        fromLauncher,
        intercepted: false,
        reason:
          'Anti-Spy Activity Shield is disabled. Enable it to enforce FLAG_SECURE, HIDE_OVERLAY_WINDOWS, touch-obscured blocking, and overlay dismissal over AlertShield.',
        actionHint: 'enable-antispy',
        timestamp,
      };
    }

    if (!state.accessGuardEnabled) {
      return {
        id,
        app,
        type,
        detail: normalizedDetail,
        fromLauncher,
        intercepted: false,
        reason:
          'Screen & Overlay Guard is turned off. FLAG_SECURE still hides screenshots, but Accessibility Guard must be enabled to dismiss active overlays.',
        actionHint: 'enable-access',
        timestamp,
      };
    }

    return {
      id,
      app,
      type,
      detail: normalizedDetail,
      fromLauncher,
      intercepted: true,
      reason: `Anti-Spy Activity Shield blocked screen capture with FLAG_SECURE (IPv4/IPv6 setting: ${state.ipPreference.toUpperCase()}) and AlertGuardAccessibilityService dismissed the intrusive overlay covering AlertShield.`,
      timestamp,
    };
  }

  if (type === 'Full-Screen Notification' && !state.notifGuardEnabled) {
    return {
      id,
      app,
      type,
      detail: normalizedDetail,
      fromLauncher,
      intercepted: false,
      reason: 'Notification Guard is turned off. Enable it to intercept full-screen notifications.',
      actionHint: 'enable-notif',
      timestamp,
    };
  }

  if (
    (type === 'Fullscreen Overlay' ||
      type === 'Screen Takeover' ||
      type === 'System Popup / Dialog') &&
    !state.accessGuardEnabled
  ) {
    return {
      id,
      app,
      type,
      detail: normalizedDetail,
      fromLauncher,
      intercepted: false,
      reason: 'Screen & Overlay Guard is turned off. Enable it to dismiss overlays, system popups, and screen takeovers.',
      actionHint: 'enable-access',
      timestamp,
    };
  }

  if (type === 'System Popup / Dialog' && (!state.highOsEnforcementEnabled || !state.blockSmallPopupsEnabled)) {
    return {
      id,
      app,
      type,
      detail: normalizedDetail,
      fromLauncher,
      intercepted: false,
      reason:
        'High-OS Enforcement Mode (and Small Popups & Dialogs >=3%) is disabled. Enable it to block small dialogs and system popup overlays from selected apps.',
      actionHint: 'enable-highos',
      timestamp,
    };
  }

  if (!state.blockedPackages.includes(app.packageName)) {
    return {
      id,
      app,
      type,
      detail: normalizedDetail,
      fromLauncher,
      intercepted: false,
      reason: `${app.appName} is not on your blocked list, so this alert was permitted.`,
      actionHint: 'block-app',
      timestamp,
    };
  }

  if (type === 'Screen Takeover' && fromLauncher) {
    return {
      id,
      app,
      type,
      detail: normalizedDetail,
      fromLauncher,
      intercepted: false,
      reason: 'Because you opened this app from the Home launcher, AlertGuardAccessibilityService treated it as user-initiated.',
      actionHint: 'launcher',
      timestamp,
    };
  }

  const interceptReason =
    type === 'Full-Screen Notification'
      ? `AlertNotificationInterceptor ${state.suppressAllHeadsUpEnabled && state.highOsEnforcementEnabled ? 'cancelled the alert (and snoozes stubborn ongoing alerts for 1h)' : 'cancelled the notification containing a fullScreenIntent'} (IPv4/IPv6: ${state.ipPreference.toUpperCase()}).`
      : type === 'System Popup / Dialog'
        ? `High-OS Accessibility Guard dismissed the dialog/popup overlay (≥3% screen, 300ms response)${state.escalateHomeEnabled ? ' and escalates to GLOBAL_ACTION_HOME if it reappears within 2.5s' : ''}.`
        : type === 'Fullscreen Overlay'
          ? `AlertGuardAccessibilityService detected a floating overlay window from a blocked package and triggered ${state.highOsEnforcementEnabled && state.escalateHomeEnabled ? 'BACK (escalating to HOME if persistent)' : 'BACK'} (IPv4/IPv6: ${state.ipPreference.toUpperCase()}).`
          : `AlertGuardAccessibilityService detected an unexpected fullscreen activity takeover and triggered BACK (IPv4/IPv6: ${state.ipPreference.toUpperCase()}).`;

  return {
    id,
    app,
    type,
    detail: normalizedDetail,
    fromLauncher,
    intercepted: true,
    reason: interceptReason,
    timestamp,
  };
}

export function appendLog(logs: BlockedEvent[], event: BlockedEvent): BlockedEvent[] {
  return [event, ...logs].slice(0, MAX_LOGS);
}
