import { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Shield,
  ShieldOff,
  Play,
  ArrowRight,
  BellOff,
  Layers,
  EyeOff,
  Zap,
  Copy,
  Check,
  Terminal,
} from 'lucide-react';
import { AlertType, AuditedApp, BlockedEvent, GuardSetupId } from '../types';
import { formatTime } from '../data/appsCatalog';
import { ToggleSwitch } from './ToggleSwitch';

interface ShieldViewProps {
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
  apps: AuditedApp[];
  onToggleShield: (enabled: boolean) => void;
  onOpenGuardSetup: (guard: GuardSetupId) => void;
  onToggleGuard: (guard: GuardSetupId, enabled: boolean) => void;
  onTogglePolicy: (
    policy:
      | 'lockScreen'
      | 'antiSpy'
      | 'hideRecents'
      | 'standby'
      | 'highOs'
      | 'blockSmallPopups'
      | 'escalateHome'
      | 'suppressAllHeadsUp'
      | 'bootAutoStart'
      | 'batteryUnrestricted',
    enabled: boolean,
  ) => void;
  onSelectIpPreference: (pref: 'dual' | 'ipv4' | 'ipv6') => void;
  onSimulateAlert: (params: {
    packageName: string;
    type: AlertType;
    detail: string;
    fromLauncher: boolean;
  }) => void;
  onNavigateTab: (tab: 'apps' | 'logs') => void;
}

const ALERT_TYPES: AlertType[] = [
  'Full-Screen Notification',
  'System Popup / Dialog',
  'Fullscreen Overlay',
  'Screen Takeover',
  'Activity Spy Attempt',
];

export function ShieldView({
  shieldEnabled,
  notifGuardEnabled,
  accessGuardEnabled,
  overlayPermissionEnabled,
  writeSettingsEnabled,
  usageAccessEnabled,
  lockScreenLaunchEnabled,
  antiSpyEnabled,
  hideFromRecentsEnabled,
  standbyEnabled,
  highOsEnforcementEnabled,
  blockSmallPopupsEnabled,
  escalateHomeEnabled,
  suppressAllHeadsUpEnabled,
  bootAutoStartEnabled,
  batteryUnrestrictedEnabled,
  ipPreference,
  blockedPackages,
  logs,
  apps,
  onToggleShield,
  onOpenGuardSetup,
  onToggleGuard,
  onTogglePolicy,
  onSelectIpPreference,
  onSimulateAlert,
  onNavigateTab,
}: ShieldViewProps) {
  const defaultApp =
    apps.find((a) => a.packageName === 'com.samsung.android.kgclient') ??
    apps.find((a) => a.packageName === 'com.android.deviceservice') ??
    apps[0];

  const [simPackage, setSimPackage] = useState(defaultApp?.packageName ?? '');
  const [simType, setSimType] = useState<AlertType>('System Popup / Dialog');
  const [simDetail, setSimDetail] = useState('');
  const [fromLauncher, setFromLauncher] = useState(false);
  const [copiedAdb, setCopiedAdb] = useState(false);

  const adbCommands = [
    'adb shell dumpsys deviceidle whitelist +com.example.alertshield',
    ...blockedPackages
      .filter((pkg) => !pkg.startsWith('kernel:'))
      .sort()
      .flatMap((pkg) => [
        `adb shell appops set ${pkg} SYSTEM_ALERT_WINDOW ignore`,
        `adb shell appops set ${pkg} USE_FULL_SCREEN_INTENT deny`,
        `adb shell cmd appops set ${pkg} POST_NOTIFICATION ignore`,
      ]),
  ].join('\n');

  const handleCopyAdb = async () => {
    try {
      await navigator.clipboard.writeText(adbCommands);
      setCopiedAdb(true);
      window.setTimeout(() => setCopiedAdb(false), 1800);
    } catch {
      // Clipboard may be restricted in iframe context
    }
  };

  const allGuardsActive = notifGuardEnabled && accessGuardEnabled;
  const fullyProtected =
    shieldEnabled && allGuardsActive && standbyEnabled && highOsEnforcementEnabled;

  const missingGuards = [
    !notifGuardEnabled ? 'Notification Guard' : null,
    !accessGuardEnabled ? 'Screen & Overlay Guard' : null,
    !standbyEnabled ? 'Standby Service' : null,
  ].filter(Boolean);

  const activeCapabilitiesCount =
    (overlayPermissionEnabled ? 1 : 0) +
    (writeSettingsEnabled ? 1 : 0) +
    (usageAccessEnabled ? 1 : 0);

  const recentLogs = logs.slice(0, 4);

  const handleRunSimulation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!simPackage) return;
    onSimulateAlert({
      packageName: simPackage,
      type: simType,
      detail: simDetail,
      fromLauncher,
    });
  };

  return (
    <div className="space-y-8">
      {/* Hero Status Banner */}
      <section
        className={`rounded-xl border p-6 transition-colors duration-200 ${
          fullyProtected
            ? 'border-teal-200 bg-teal-50/70'
            : 'border-amber-200 bg-amber-50/70'
        }`}
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${
                fullyProtected
                  ? 'bg-teal-700 text-white'
                  : 'bg-amber-600 text-white'
              }`}
            >
              {shieldEnabled ? (
                <Shield className="h-5 w-5" />
              ) : (
                <ShieldOff className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                {!shieldEnabled
                  ? 'Shield Paused'
                  : fullyProtected
                    ? 'Shield Active (120Hz & Standby)'
                    : 'Setup Required'}
              </h2>
              <p className="mt-1 text-sm text-slate-700">
                {!shieldEnabled
                  ? 'Alert interception is temporarily paused across all blocked apps.'
                  : fullyProtected
                    ? 'Standby foreground service active, background enforcement preserved, and 120Hz refresh enabled.'
                    : `Enable ${missingGuards.join(', ')} for uninterrupted background protection.`}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 tabular-nums">
                <span>{blockedPackages.length} apps blocked</span>
                <span aria-hidden="true">·</span>
                <span>{logs.length} alerts suppressed</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-medium text-teal-800">
                  <Zap className="h-3 w-3" />
                  120Hz Smooth
                </span>
                <span aria-hidden="true">·</span>
                <span>IP: {ipPreference.toUpperCase()}</span>
                <span aria-hidden="true">·</span>
                <span>{standbyEnabled ? 'Standby On' : 'Standby Off'}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-center">
            <span className="text-sm font-medium text-slate-800 whitespace-nowrap">
              {shieldEnabled ? 'On' : 'Off'}
            </span>
            <ToggleSwitch
              checked={shieldEnabled}
              onChange={onToggleShield}
              label="Toggle master shield"
            />
          </div>
        </div>
      </section>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Standby & Background, IP Preferences, Guards, System Capabilities, Privacy, Logs */}
        <div className="space-y-8 lg:col-span-7">
          {/* High-OS Popup & Overlay Enforcement */}
          <section>
            <div className="mb-3 flex items-baseline justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                High-OS Popup &amp; Overlay Enforcement
              </h3>
              <span className="text-xs text-slate-500 tabular-nums">
                {highOsEnforcementEnabled ? 'Active (300ms rapid guard)' : 'Standard'}
              </span>
            </div>

            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              <PolicyRow
                title="High-OS Enforcement Mode"
                description="Aggressively intercepts popups, overlays, dialogs, and high-priority alerts from every selected system app."
                symbol="AlertGuardAccessibilityService · 300ms cooldown"
                checked={highOsEnforcementEnabled}
                onChange={(val) => onTogglePolicy('highOs', val)}
              />
              <PolicyRow
                title="Block Small Popups & Dialogs (≥3%)"
                description="Lowers overlay threshold from 45% to 3% screen area and closes AlertDialog / PopupWindow overlays from blocked system apps."
                symbol="TYPE_SYSTEM · TYPE_APPLICATION · Dialog/Popup match"
                checked={blockSmallPopupsEnabled}
                onChange={(val) => onTogglePolicy('blockSmallPopups', val)}
              />
              <PolicyRow
                title="Escalate Persistent Popups to HOME"
                description="If a blocked system app re-opens a popup within 2.5s after BACK, escalates automatically to GLOBAL_ACTION_HOME."
                symbol="GLOBAL_ACTION_BACK → GLOBAL_ACTION_HOME"
                checked={escalateHomeEnabled}
                onChange={(val) => onTogglePolicy('escalateHome', val)}
              />
              <PolicyRow
                title="Suppress All Alerts & Ongoing Snooze"
                description="Cancels all heads-up/high-priority alerts from blocked apps and snoozes stubborn ongoing system alerts for 1 hour."
                symbol="cancelNotification · snoozeNotification(1h)"
                checked={suppressAllHeadsUpEnabled}
                onChange={(val) => onTogglePolicy('suppressAllHeadsUp', val)}
              />
              <PolicyRow
                title="Unrestricted Battery (Doze Exempt)"
                description="Exempts AlertShield from Android Doze and Samsung Deep Sleep so background enforcement never stops."
                symbol="REQUEST_IGNORE_BATTERY_OPTIMIZATIONS"
                checked={batteryUnrestrictedEnabled}
                onChange={(val) => onTogglePolicy('batteryUnrestricted', val)}
              />
              <PolicyRow
                title="Auto-Start on Boot & Update"
                description="Automatically restarts AlertStandbyService after device reboot or app update."
                symbol="BootRestartReceiver · LOCKED_BOOT_COMPLETED"
                checked={bootAutoStartEnabled}
                onChange={(val) => onTogglePolicy('bootAutoStart', val)}
              />
            </div>

            {/* Optional Elevated ADB / Shizuku Lockdown */}
            <div className="mt-4 rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Terminal className="h-4 w-4 text-teal-700 shrink-0" />
                    <h4 className="text-sm font-semibold text-slate-900">
                      Elevated OS Lockdown (Optional ADB / Shizuku)
                    </h4>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    On non-rooted Android, standard apps cannot execute privileged <span className="font-mono">appops</span> commands directly. Run these commands once via PC ADB or Shizuku to enforce OS-level overlay, FSI, and notification denial on your currently blocked packages.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyAdb}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  {copiedAdb ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-teal-700" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy ADB Commands
                    </>
                  )}
                </button>
              </div>
              <pre className="mt-3 max-h-40 overflow-auto rounded-lg border border-slate-200 bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-slate-100">
                {adbCommands}
              </pre>
            </div>
          </section>

          {/* Standby & Background Enforcement */}
          <section>
            <div className="mb-3 flex items-baseline justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Standby &amp; Background Enforcement
              </h3>
              <span className="text-xs text-slate-500 tabular-nums">
                {standbyEnabled ? 'Active (Background Protected)' : 'Inactive'}
              </span>
            </div>

            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              <PolicyRow
                title="Persistent Standby Foreground Service"
                description="Keeps AlertStandbyService running with a wake lock, AlarmManager task-removed restart, and persistent notification so enforcement is never dropped in the background."
                symbol="AlertStandbyService · START_STICKY · onTaskRemoved · PARTIAL_WAKE_LOCK"
                checked={standbyEnabled}
                onChange={(val) => onTogglePolicy('standby', val)}
              />
            </div>
          </section>

          {/* Network IPv4 & IPv6 Customization */}
          <section>
            <div className="mb-3 flex items-baseline justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Network IP Version Customization
              </h3>
              <span className="text-xs text-slate-500 tabular-nums">
                {ipPreference.toUpperCase()} Mode
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">
                    IPv4 &amp; IPv6 Routing Preference
                  </h4>
                  <p className="mt-1 text-sm text-slate-600">
                    Customize network protocol choices for background telemetry, security audit logging, and socket connection filtering.
                  </p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onSelectIpPreference('dual')}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    ipPreference === 'dual'
                      ? 'border-teal-700 bg-teal-50 text-teal-900 font-semibold'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Dual-Stack (IPv4+IPv6)
                </button>
                <button
                  type="button"
                  onClick={() => onSelectIpPreference('ipv4')}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    ipPreference === 'ipv4'
                      ? 'border-teal-700 bg-teal-50 text-teal-900 font-semibold'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  IPv4 Only
                </button>
                <button
                  type="button"
                  onClick={() => onSelectIpPreference('ipv6')}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    ipPreference === 'ipv6'
                      ? 'border-teal-700 bg-teal-50 text-teal-900 font-semibold'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  IPv6 Only
                </button>
              </div>
              <p className="mt-3 font-mono text-[11px] text-slate-400">
                Current rule preference: {ipPreference === 'dual' ? 'InetAddress.getAllByName (IPv4/IPv6 fallback)' : ipPreference === 'ipv4' ? 'IPv4 forced routing (Inet4Address preference)' : 'IPv6 forced routing (Inet6Address preference)'}
              </p>
            </div>
          </section>

          <section>
            <div className="mb-3 flex items-baseline justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Required Guards
              </h3>
              <span className="text-xs text-slate-500 tabular-nums">
                {(notifGuardEnabled ? 1 : 0) + (accessGuardEnabled ? 1 : 0)} of 2 active
              </span>
            </div>

            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              <PermissionRow
                title="Notification Guard"
                description="Intercepts and cancels intrusive full-screen notifications from blocked apps."
                symbol="AlertNotificationInterceptor"
                enabled={notifGuardEnabled}
                onDisable={() => onToggleGuard('notif', false)}
                onEnable={() => onOpenGuardSetup('notif')}
              />
              <PermissionRow
                title="Screen & Overlay Guard"
                description="Manages screen activity and dismisses fullscreen popups and overlay takeovers."
                symbol="AlertGuardAccessibilityService"
                enabled={accessGuardEnabled}
                onDisable={() => onToggleGuard('access', false)}
                onEnable={() => onOpenGuardSetup('access')}
              />
            </div>
          </section>

          {/* System Capabilities */}
          <section>
            <div className="mb-3 flex items-baseline justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                System Capabilities
              </h3>
              <span className="text-xs text-slate-500 tabular-nums">
                {activeCapabilitiesCount} of 3 granted
              </span>
            </div>

            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              <PermissionRow
                title="Display Over Other Apps"
                description="Allows AlertShield to show protective controls and overlays on top of active apps."
                symbol="SYSTEM_ALERT_WINDOW"
                enabled={overlayPermissionEnabled}
                onDisable={() => onToggleGuard('overlay', false)}
                onEnable={() => onOpenGuardSetup('overlay')}
              />
              <PermissionRow
                title="Modify System Settings"
                description="Allows AlertShield to adjust supported system settings such as screen-off timeout."
                symbol="WRITE_SETTINGS"
                enabled={writeSettingsEnabled}
                onDisable={() => onToggleGuard('writeSettings', false)}
                onEnable={() => onOpenGuardSetup('writeSettings')}
              />
              <PermissionRow
                title="Screen Activity Control"
                description="Monitors foreground screen activity via Usage Access alongside Accessibility Guard."
                symbol="PACKAGE_USAGE_STATS"
                enabled={usageAccessEnabled}
                onDisable={() => onToggleGuard('usage', false)}
                onEnable={() => onOpenGuardSetup('usage')}
              />
            </div>
          </section>

          {/* Lock Screen & Privacy Protection */}
          <section>
            <div className="mb-3 flex items-baseline justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Lock Screen &amp; Privacy Hardening
              </h3>
              <span className="text-xs text-slate-500 tabular-nums">
                {(lockScreenLaunchEnabled ? 1 : 0) +
                  (antiSpyEnabled ? 1 : 0) +
                  (hideFromRecentsEnabled ? 1 : 0)}{' '}
                of 3 enabled
              </span>
            </div>

            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              <PolicyRow
                title="Allow Launch on Lock Screen"
                description="Enables showWhenLocked, turnScreenOn, and wake-display flags so AlertShield can launch over the lock screen."
                symbol="showWhenLocked · turnScreenOn · DISABLE_KEYGUARD"
                checked={lockScreenLaunchEnabled}
                onChange={(val) => onTogglePolicy('lockScreen', val)}
              />
              <PolicyRow
                title="Anti-Spy Activity Shield"
                description="Enforces FLAG_SECURE, hides untrusted overlays over AlertShield, blocks obscured touches, disables cloud/device backups, and dismisses spying overlays."
                symbol="FLAG_SECURE · HIDE_OVERLAY_WINDOWS · data_extraction_rules"
                checked={antiSpyEnabled}
                onChange={(val) => onTogglePolicy('antiSpy', val)}
              />
              <PolicyRow
                title="Hide from Recents"
                description="Excludes AlertShield from the recent apps switcher and suppresses thumbnail capture."
                symbol="setExcludeFromRecents · setRecentsScreenshotEnabled(false)"
                checked={hideFromRecentsEnabled}
                onChange={(val) => onTogglePolicy('hideRecents', val)}
              />
            </div>

            <p className="mt-2.5 text-xs text-slate-500">
              Platform note: On non-rooted Android devices, standard apps cannot kernel-block privileged OS services from system-level telemetry. AlertShield applies every enforceable Android protection against overlays, screen capture, tapjacking, and data extraction.
            </p>
          </section>

          {/* Recent Suppressed Activity */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Recent Suppressed Alerts
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab('logs')}
                className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 transition-colors hover:text-teal-800 whitespace-nowrap shrink-0"
              >
                View all logs
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {recentLogs.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-center">
                <p className="text-sm text-slate-600">
                  No fullscreen alerts blocked yet. Run a test alert to see how AlertShield responds.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                {recentLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start justify-between gap-4 px-5 py-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-sm font-medium text-slate-900 truncate">
                          {log.appName}
                        </span>
                        <span className="text-xs text-slate-400" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs font-medium text-teal-700">
                          {log.type}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500 truncate">
                        {log.detail}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-xs text-slate-400 tabular-nums">
                      {formatTime(log.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right: Interactive Alert Simulator */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5 lg:sticky lg:top-24">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Test Alert Simulator
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Verify your block rules, standby service, and IPv4/IPv6 rules before deploying to a device.
              </p>
            </div>
          </div>

          <form onSubmit={handleRunSimulation} className="space-y-4">
            <div>
              <label
                htmlFor="sim-app"
                className="mb-1.5 block text-xs font-medium text-slate-700"
              >
                Source app
              </label>
              <select
                id="sim-app"
                value={simPackage}
                onChange={(e) => setSimPackage(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
              >
                {apps.map((app) => {
                  const isBlocked = blockedPackages.includes(app.packageName);
                  const suffix = app.isProtected
                    ? 'Protected'
                    : isBlocked
                      ? 'Blocked'
                      : 'Allowed';
                  return (
                    <option key={app.packageName} value={app.packageName}>
                      {app.appName} — {suffix}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-medium text-slate-700">
                Alert type
              </span>
              <div className="grid grid-cols-1 gap-2">
                {ALERT_TYPES.map((type) => {
                  const active = simType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setSimType(type)}
                      className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${
                        active
                          ? 'border-teal-700 bg-teal-50/70 font-medium text-teal-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>{type}</span>
                      {type === 'Full-Screen Notification' ? (
                        <BellOff className="h-4 w-4 shrink-0 text-slate-400" />
                      ) : type === 'Activity Spy Attempt' ? (
                        <EyeOff className="h-4 w-4 shrink-0 text-slate-400" />
                      ) : (
                        <Layers className="h-4 w-4 shrink-0 text-slate-400" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="sim-detail"
                className="mb-1.5 block text-xs font-medium text-slate-700"
              >
                Alert title or detail (optional)
              </label>
              <input
                id="sim-detail"
                type="text"
                value={simDetail}
                onChange={(e) => setSimDetail(e.target.value)}
                placeholder={
                  simType === 'Full-Screen Notification'
                    ? 'e.g. Device diagnostic alert'
                    : simType === 'Activity Spy Attempt'
                      ? 'e.g. Overlay probe over AlertShield'
                      : 'e.g. Fullscreen promotion overlay'
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
              />
            </div>

            {simType === 'Screen Takeover' && (
              <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={fromLauncher}
                  onChange={(e) => setFromLauncher(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-teal-700"
                />
                <span>
                  Launched directly from Home launcher (user-initiated opens are allowed by AlertGuardAccessibilityService).
                </span>
              </label>
            )}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
            >
              <Play className="h-4 w-4" />
              Trigger Test Alert
            </button>
          </form>

          <div className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500">
            <span>Blocked apps are managed in the </span>
            <button
              type="button"
              onClick={() => onNavigateTab('apps')}
              className="font-medium text-teal-700 underline-offset-2 hover:underline"
            >
              Apps Audit list
            </button>
            <span>. Protected system packages are never blocked.</span>
          </div>
        </section>
      </div>
    </div>
  );
}

function PermissionRow({
  title,
  description,
  symbol,
  enabled,
  onEnable,
  onDisable,
}: {
  title: string;
  description: string;
  symbol: string;
  enabled: boolean;
  onEnable: () => void;
  onDisable: () => void;
}) {
  return (
    <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3.5">
        <div className="mt-0.5 shrink-0">
          {enabled ? (
            <CheckCircle2 className="h-5 w-5 text-teal-700" />
          ) : (
            <AlertTriangle className="h-5 w-5 text-amber-600" />
          )}
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-900">{title}</span>
            <span className="text-xs text-slate-500">
              · {enabled ? 'Active' : 'Disabled'}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600">{description}</p>
          <p className="mt-1.5 font-mono text-xs text-slate-400">{symbol}</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 pl-8 sm:pl-0">
        {enabled ? (
          <button
            type="button"
            onClick={onDisable}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            Disable
          </button>
        ) : (
          <button
            type="button"
            onClick={onEnable}
            className="rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
          >
            Enable
          </button>
        )}
      </div>
    </div>
  );
}

function PolicyRow({
  title,
  description,
  symbol,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  symbol: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 p-5">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-slate-900">{title}</span>
          <span className="text-xs text-slate-500">
            · {checked ? 'Enabled' : 'Off'}
          </span>
        </div>
        <p className="mt-1 text-sm text-slate-600">{description}</p>
        <p className="mt-1.5 font-mono text-xs text-slate-400 break-words">
          {symbol}
        </p>
      </div>
      <div className="pt-0.5 shrink-0">
        <ToggleSwitch
          checked={checked}
          onChange={onChange}
          label={`Toggle ${title}`}
        />
      </div>
    </div>
  );
}
