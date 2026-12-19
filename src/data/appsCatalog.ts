import { AuditedApp } from '../types';

export const SELF_PACKAGE_NAME = 'com.example.alertshield';

export const PROTECTED_PACKAGES = new Set<string>([
  'com.android.systemui',
  'com.android.phone',
  'com.android.server.telecom',
  'com.google.android.dialer',
  'com.samsung.android.dialer',
  'com.android.deskclock',
  'com.google.android.deskclock',
  'com.sec.android.app.clockpackage',
]);

export const DEFAULT_APPS: AuditedApp[] = [
  {
    packageName: 'com.android.deviceservice',
    appName: 'Device Service',
    requestsFullScreenIntent: true,
    requestsOverlay: true,
    isSystemApp: true,
    versionName: '4.12.3',
    note: 'Device management and background service capable of triggering full-screen intents and overlay alerts.',
  },
  {
    packageName: 'com.flashdeals.alerts',
    appName: 'FlashDeals Offers',
    requestsFullScreenIntent: true,
    requestsOverlay: true,
    isSystemApp: false,
    versionName: '6.4.1',
    note: 'Promotional shopping utility that frequently launches full-screen deal takeovers.',
  },
  {
    packageName: 'com.quickloan.reminders',
    appName: 'QuickLoan Reminders',
    requestsFullScreenIntent: true,
    requestsOverlay: true,
    isSystemApp: false,
    versionName: '2.9.0',
    note: 'Finance reminder app requesting both overlay and full-screen notification permissions.',
  },
  {
    packageName: 'com.streamhub.live',
    appName: 'StreamHub Live',
    requestsFullScreenIntent: true,
    requestsOverlay: false,
    isSystemApp: false,
    versionName: '8.1.4',
    note: 'Uses full-screen intents for scheduled broadcast alerts.',
  },
  {
    packageName: 'com.cleanboost.optimizer',
    appName: 'CleanBoost Tool',
    requestsFullScreenIntent: false,
    requestsOverlay: true,
    isSystemApp: false,
    versionName: '3.2.7',
    note: 'Requests display-over-other-apps permission for charging and storage popups.',
  },
  {
    packageName: 'com.socialchat.messenger',
    appName: 'ChatPulse',
    requestsFullScreenIntent: true,
    requestsOverlay: true,
    isSystemApp: false,
    versionName: '14.0.2',
    note: 'Messaging app using full-screen intents for voice calls and bubble overlays.',
  },
  {
    packageName: 'com.weathercast.daily',
    appName: 'WeatherCast Pro',
    requestsFullScreenIntent: false,
    requestsOverlay: true,
    isSystemApp: false,
    versionName: '5.3.0',
    note: 'Requests overlay permission for floating severe-weather banners.',
  },
  {
    packageName: 'com.android.vending.updates',
    appName: 'System Update Helper',
    requestsFullScreenIntent: true,
    requestsOverlay: false,
    isSystemApp: true,
    versionName: '11.2.0',
    note: 'System updater capable of scheduling full-screen restart prompts.',
  },
  {
    packageName: 'com.oem.warranty.hub',
    appName: 'Care & Warranty',
    requestsFullScreenIntent: false,
    requestsOverlay: true,
    isSystemApp: true,
    versionName: '1.8.6',
    note: 'Preinstalled OEM service with overlay window capability.',
  },
  {
    packageName: 'com.readnotes.pocket',
    appName: 'Pocket Notes',
    requestsFullScreenIntent: false,
    requestsOverlay: false,
    isSystemApp: false,
    versionName: '4.0.5',
    note: 'Standard offline note editor with no intrusive display permissions.',
  },
  {
    packageName: 'com.trailmaps.offline',
    appName: 'TrailMaps',
    requestsFullScreenIntent: false,
    requestsOverlay: false,
    isSystemApp: false,
    versionName: '7.6.2',
    note: 'Navigation app without overlay or full-screen intent requests.',
  },
  {
    packageName: 'com.calmradio.music',
    appName: 'CalmRadio',
    requestsFullScreenIntent: false,
    requestsOverlay: false,
    isSystemApp: false,
    versionName: '3.11.1',
    note: 'Audio player using standard media controls.',
  },
  {
    packageName: 'com.android.systemui',
    appName: 'System UI',
    requestsFullScreenIntent: true,
    requestsOverlay: true,
    isSystemApp: true,
    isProtected: true,
    versionName: '15.0',
    note: 'Core Android interface. Always protected from blocking.',
  },
  {
    packageName: 'com.google.android.dialer',
    appName: 'Phone',
    requestsFullScreenIntent: true,
    requestsOverlay: true,
    isSystemApp: true,
    isProtected: true,
    versionName: '154.0',
    note: 'Required for incoming phone calls. Always protected from blocking.',
  },
  {
    packageName: 'com.google.android.deskclock',
    appName: 'Clock',
    requestsFullScreenIntent: true,
    requestsOverlay: false,
    isSystemApp: true,
    isProtected: true,
    versionName: '7.9',
    note: 'Required for alarms and timers. Always protected from blocking.',
  },
  {
    packageName: 'com.android.server.telecom',
    appName: 'Telecom Service',
    requestsFullScreenIntent: true,
    requestsOverlay: false,
    isSystemApp: true,
    isProtected: true,
    versionName: '15.0',
    note: 'Core call routing service. Always protected from blocking.',
  },
];

export function sortAuditedApps(apps: AuditedApp[]): AuditedApp[] {
  return [...apps].sort((a, b) => {
    const aCapable = a.requestsFullScreenIntent || a.requestsOverlay ? 1 : 0;
    const bCapable = b.requestsFullScreenIntent || b.requestsOverlay ? 1 : 0;
    if (aCapable !== bCapable) return bCapable - aCapable;
    if (a.isSystemApp !== b.isSystemApp) return a.isSystemApp ? 1 : -1;
    return a.appName.toLowerCase().localeCompare(b.appName.toLowerCase());
  });
}

export function isProtectedPackage(packageName: string): boolean {
  return PROTECTED_PACKAGES.has(packageName) || packageName === SELF_PACKAGE_NAME;
}

export function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString([], {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatDateTime(timestamp: number): string {
  const date = new Date(timestamp);
  return `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })} · ${formatTime(timestamp)}`;
}
