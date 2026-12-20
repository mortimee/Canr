export type AlertType =
  | 'Full-Screen Notification'
  | 'Fullscreen Overlay'
  | 'System Popup / Dialog'
  | 'Screen Takeover'
  | 'Activity Spy Attempt';

export type GuardSetupId = 'notif' | 'access' | 'overlay' | 'writeSettings' | 'usage';

export type TabId = 'shield' | 'apps' | 'logs' | 'android';

export type AppFilter =
  | 'all'
  | 'system'
  | 'samsung'
  | 'kernel'
  | 'flagged'
  | 'blocked'
  | 'protected';

export interface AuditedApp {
  packageName: string;
  appName: string;
  requestsFullScreenIntent: boolean;
  requestsOverlay: boolean;
  isSystemApp: boolean;
  isProtected?: boolean;
  isCustom?: boolean;
  uid?: number;
  uidLabel?: string;
  vendor?: 'android' | 'samsung' | 'kernel' | 'third-party';
  isKernelOrCoreUid?: boolean;
  versionName?: string;
  note?: string;
}

export interface AppPermissionOverride {
  fsiAllowed?: boolean;
  overlayAllowed?: boolean;
}

export interface BlockedEvent {
  id: string;
  packageName: string;
  appName: string;
  type: AlertType;
  detail: string;
  timestamp: number;
}

export interface SimulationResult {
  id: string;
  app: AuditedApp;
  type: AlertType;
  detail: string;
  fromLauncher: boolean;
  intercepted: boolean;
  reason: string;
  actionHint?:
    | 'enable-shield'
    | 'enable-notif'
    | 'enable-access'
    | 'enable-antispy'
    | 'enable-standby'
    | 'enable-highos'
    | 'block-app'
    | 'protected'
    | 'launcher';
  timestamp: number;
}

export interface AndroidFileEntry {
  path: string;
  language: 'kotlin' | 'xml' | 'gradle' | 'properties' | 'yaml' | 'md' | 'text';
  content: string;
}

export interface PersistedShieldState {
  shieldEnabled: boolean;
  notifGuardEnabled: boolean;
  accessGuardEnabled: boolean;
  overlayPermissionEnabled: boolean;
  writeSettingsEnabled: boolean;
  usageAccessEnabled: boolean;
  lockScreenLaunchEnabled: boolean;
  antiSpyEnabled: boolean;
  hideFromRecentsEnabled: boolean;
  standbyEnabled: boolean;
  highOsEnforcementEnabled: boolean;
  blockSmallPopupsEnabled: boolean;
  escalateHomeEnabled: boolean;
  suppressAllHeadsUpEnabled: boolean;
  bootAutoStartEnabled: boolean;
  batteryUnrestrictedEnabled: boolean;
  ipPreference: 'dual' | 'ipv4' | 'ipv6';
  blockedPackages: string[];
  logs: BlockedEvent[];
  customApps: AuditedApp[];
  permissionOverrides: Record<string, AppPermissionOverride>;
}
