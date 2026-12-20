import { useEffect, useMemo, useState } from 'react';
import { Shield, LayoutGrid, History, Code2 } from 'lucide-react';
import {
  AlertType,
  AppPermissionOverride,
  AuditedApp,
  GuardSetupId,
  PersistedShieldState,
  SimulationResult,
  TabId,
} from './types';
import {
  appendLog,
  createBlockedEvent,
  evaluateSimulatedAlert,
  getAllApps,
  loadShieldState,
  saveShieldState,
} from './store/ruleRepository';
import { isProtectedPackage } from './data/appsCatalog';
import { ShieldView } from './components/ShieldView';
import { AppsView } from './components/AppsView';
import { LogsView } from './components/LogsView';
import { AndroidProjectView } from './components/AndroidProjectView';
import { AppSettingsModal } from './components/AppSettingsModal';
import { AddAppModal } from './components/AddAppModal';
import { GuardSetupModal } from './components/GuardSetupModal';
import { SimulationOverlay } from './components/SimulationOverlay';
import { ToggleSwitch } from './components/ToggleSwitch';
import { PWAInstallButton } from './components/PWAInstallButton';

export default function App() {
  const [state, setState] = useState<PersistedShieldState>(() => loadShieldState());
  const [activeTab, setActiveTab] = useState<TabId>('shield');
  const [settingsModal, setSettingsModal] = useState<{
    app: AuditedApp;
    focus: 'fsi' | 'overlay' | 'info';
  } | null>(null);
  const [showAddApp, setShowAddApp] = useState(false);
  const [guardSetup, setGuardSetup] = useState<GuardSetupId | null>(null);
  const [simResult, setSimResult] = useState<SimulationResult | null>(null);

  useEffect(() => {
    saveShieldState(state);
  }, [state]);

  const allApps = useMemo(() => getAllApps(state.customApps), [state.customApps]);

  const navItems: { id: TabId; label: string; icon: typeof Shield; count?: number }[] = [
    { id: 'shield', label: 'Shield', icon: Shield },
    { id: 'apps', label: 'Apps', icon: LayoutGrid, count: state.blockedPackages.length },
    { id: 'logs', label: 'Logs', icon: History, count: state.logs.length },
    { id: 'android', label: 'Android Project', icon: Code2 },
  ];

  const handleToggleShield = (enabled: boolean) => {
    setState((prev) => ({ ...prev, shieldEnabled: enabled }));
  };

  const handleToggleGuard = (guard: GuardSetupId, enabled: boolean) => {
    setState((prev) => ({
      ...prev,
      notifGuardEnabled: guard === 'notif' ? enabled : prev.notifGuardEnabled,
      accessGuardEnabled: guard === 'access' ? enabled : prev.accessGuardEnabled,
      overlayPermissionEnabled:
        guard === 'overlay' ? enabled : prev.overlayPermissionEnabled,
      writeSettingsEnabled:
        guard === 'writeSettings' ? enabled : prev.writeSettingsEnabled,
      usageAccessEnabled: guard === 'usage' ? enabled : prev.usageAccessEnabled,
    }));
  };

  const handleTogglePolicy = (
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
  ) => {
    setState((prev) => ({
      ...prev,
      lockScreenLaunchEnabled:
        policy === 'lockScreen' ? enabled : prev.lockScreenLaunchEnabled,
      antiSpyEnabled: policy === 'antiSpy' ? enabled : prev.antiSpyEnabled,
      hideFromRecentsEnabled:
        policy === 'hideRecents' ? enabled : prev.hideFromRecentsEnabled,
      standbyEnabled: policy === 'standby' ? enabled : prev.standbyEnabled,
      highOsEnforcementEnabled:
        policy === 'highOs' ? enabled : prev.highOsEnforcementEnabled,
      blockSmallPopupsEnabled:
        policy === 'blockSmallPopups' ? enabled : prev.blockSmallPopupsEnabled,
      escalateHomeEnabled:
        policy === 'escalateHome' ? enabled : prev.escalateHomeEnabled,
      suppressAllHeadsUpEnabled:
        policy === 'suppressAllHeadsUp'
          ? enabled
          : prev.suppressAllHeadsUpEnabled,
      bootAutoStartEnabled:
        policy === 'bootAutoStart' ? enabled : prev.bootAutoStartEnabled,
      batteryUnrestrictedEnabled:
        policy === 'batteryUnrestricted'
          ? enabled
          : prev.batteryUnrestrictedEnabled,
    }));
  };

  const handleSelectIpPreference = (pref: 'dual' | 'ipv4' | 'ipv6') => {
    setState((prev) => ({ ...prev, ipPreference: pref }));
  };

  const handleToggleBlock = (packageName: string) => {
    if (isProtectedPackage(packageName)) return;
    setState((prev) => {
      const exists = prev.blockedPackages.includes(packageName);
      return {
        ...prev,
        blockedPackages: exists
          ? prev.blockedPackages.filter((pkg) => pkg !== packageName)
          : [...prev.blockedPackages, packageName],
      };
    });
  };

  const handleUpdatePermissionOverride = (
    packageName: string,
    next: AppPermissionOverride,
  ) => {
    setState((prev) => ({
      ...prev,
      permissionOverrides: {
        ...prev.permissionOverrides,
        [packageName]: next,
      },
    }));
  };

  const handleAddCustomApp = (app: AuditedApp, blockImmediately: boolean) => {
    setState((prev) => ({
      ...prev,
      customApps: [app, ...prev.customApps],
      blockedPackages: blockImmediately
        ? Array.from(new Set([...prev.blockedPackages, app.packageName]))
        : prev.blockedPackages,
    }));
  };

  const handleRemoveCustomApp = (packageName: string) => {
    setState((prev) => ({
      ...prev,
      customApps: prev.customApps.filter((a) => a.packageName !== packageName),
      blockedPackages: prev.blockedPackages.filter((pkg) => pkg !== packageName),
    }));
  };

  const handleClearLogs = () => {
    setState((prev) => ({ ...prev, logs: [] }));
  };

  const handleSimulateAlert = (params: {
    packageName: string;
    type: AlertType;
    detail: string;
    fromLauncher: boolean;
  }) => {
    const app = allApps.find((a) => a.packageName === params.packageName);
    if (!app) return;

    const result = evaluateSimulatedAlert({
      state,
      app,
      type: params.type,
      detail: params.detail,
      fromLauncher: params.fromLauncher,
    });

    if (result.intercepted) {
      const event = createBlockedEvent(app, params.type, result.detail);
      setState((prev) => ({
        ...prev,
        logs: appendLog(prev.logs, event),
      }));
    }

    setSimResult(result);
  };

  const handleQuickFixSimulation = (result: SimulationResult) => {
    if (result.actionHint === 'enable-shield') {
      handleToggleShield(true);
    } else if (result.actionHint === 'enable-notif') {
      handleToggleGuard('notif', true);
    } else if (result.actionHint === 'enable-access') {
      handleToggleGuard('access', true);
    } else if (result.actionHint === 'enable-antispy') {
      handleTogglePolicy('antiSpy', true);
    } else if (result.actionHint === 'enable-standby') {
      handleTogglePolicy('standby', true);
    } else if (result.actionHint === 'enable-highos') {
      handleTogglePolicy('highOs', true);
      handleTogglePolicy('blockSmallPopups', true);
    } else if (result.actionHint === 'block-app') {
      handleToggleBlock(result.app.packageName);
    }
    setSimResult(null);
  };

  const pageTitle: Record<TabId, string> = {
    shield: 'Shield Overview',
    apps: 'App Audit',
    logs: 'Suppressed Alerts',
    android: 'Android Project',
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111827] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between border-r border-slate-200 bg-white">
        <div className="p-5">
          <div className="flex items-center gap-2.5 px-2 pb-6">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
              <Shield className="h-4.5 w-4.5" />
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
              AlertShield
            </span>
          </div>

          <nav className="space-y-1" aria-label="Primary navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-teal-50 text-teal-900'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? 'text-teal-700' : 'text-slate-400'
                      }`}
                    />
                    {item.label}
                  </span>
                  {typeof item.count === 'number' && (
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-slate-200 p-5 space-y-3">
          <PWAInstallButton variant="sidebar" />
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-slate-900">
                {state.shieldEnabled ? 'Shield Active (120Hz)' : 'Shield Paused'}
              </div>
              <div className="text-xs text-slate-500">
                Master switch
              </div>
            </div>
            <ToggleSwitch
              checked={state.shieldEnabled}
              onChange={handleToggleShield}
              label="Master shield toggle"
            />
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:h-16 lg:px-8">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-teal-700 text-white lg:hidden shrink-0">
              <Shield className="h-4 w-4" />
            </div>
            <h1 className="text-base font-semibold tracking-tight text-slate-900 truncate lg:text-lg">
              {pageTitle[activeTab]}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton variant="header" />
            <div className="lg:hidden">
              <ToggleSwitch
                checked={state.shieldEnabled}
                onChange={handleToggleShield}
                label="Master shield toggle"
              />
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('android')}
              className="hidden sm:inline-flex items-center rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
            >
              Download Android App
            </button>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:py-8 lg:pb-12">
          {activeTab === 'shield' && (
            <ShieldView
              shieldEnabled={state.shieldEnabled}
              notifGuardEnabled={state.notifGuardEnabled}
              accessGuardEnabled={state.accessGuardEnabled}
              overlayPermissionEnabled={state.overlayPermissionEnabled}
              writeSettingsEnabled={state.writeSettingsEnabled}
              usageAccessEnabled={state.usageAccessEnabled}
              lockScreenLaunchEnabled={state.lockScreenLaunchEnabled}
              antiSpyEnabled={state.antiSpyEnabled}
              hideFromRecentsEnabled={state.hideFromRecentsEnabled}
              standbyEnabled={state.standbyEnabled}
              highOsEnforcementEnabled={state.highOsEnforcementEnabled}
              blockSmallPopupsEnabled={state.blockSmallPopupsEnabled}
              escalateHomeEnabled={state.escalateHomeEnabled}
              suppressAllHeadsUpEnabled={state.suppressAllHeadsUpEnabled}
              bootAutoStartEnabled={state.bootAutoStartEnabled}
              batteryUnrestrictedEnabled={state.batteryUnrestrictedEnabled}
              ipPreference={state.ipPreference}
              blockedPackages={state.blockedPackages}
              logs={state.logs}
              apps={allApps}
              onToggleShield={handleToggleShield}
              onOpenGuardSetup={(guard) => setGuardSetup(guard)}
              onToggleGuard={handleToggleGuard}
              onTogglePolicy={handleTogglePolicy}
              onSelectIpPreference={handleSelectIpPreference}
              onSimulateAlert={handleSimulateAlert}
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === 'apps' && (
            <AppsView
              apps={allApps}
              blockedPackages={state.blockedPackages}
              permissionOverrides={state.permissionOverrides}
              onToggleBlock={handleToggleBlock}
              onOpenSettings={(app, focus) => setSettingsModal({ app, focus })}
              onOpenAddApp={() => setShowAddApp(true)}
              onRemoveCustomApp={handleRemoveCustomApp}
            />
          )}

          {activeTab === 'logs' && (
            <LogsView
              logs={state.logs}
              onClearLogs={handleClearLogs}
              onGoToSimulator={() => setActiveTab('shield')}
            />
          )}

          {activeTab === 'android' && <AndroidProjectView />}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-4 border-t border-slate-200 bg-white/95 backdrop-blur-sm lg:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium transition-colors ${
                active ? 'text-teal-700' : 'text-slate-500'
              }`}
            >
              <Icon className="h-4.5 w-4.5" />
              <span className="truncate max-w-full">
                {item.id === 'android' ? 'Source' : item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      {settingsModal && (
        <AppSettingsModal
          app={settingsModal.app}
          focus={settingsModal.focus}
          isBlocked={state.blockedPackages.includes(settingsModal.app.packageName)}
          override={state.permissionOverrides[settingsModal.app.packageName]}
          onClose={() => setSettingsModal(null)}
          onToggleBlock={handleToggleBlock}
          onUpdateOverride={handleUpdatePermissionOverride}
        />
      )}

      {showAddApp && (
        <AddAppModal
          existingPackages={allApps.map((a) => a.packageName)}
          onClose={() => setShowAddApp(false)}
          onAdd={handleAddCustomApp}
        />
      )}

      {guardSetup && (
        <GuardSetupModal
          guard={guardSetup}
          onClose={() => setGuardSetup(null)}
          onConfirmEnable={() => handleToggleGuard(guardSetup, true)}
        />
      )}

      {simResult && (
        <SimulationOverlay
          result={simResult}
          onClose={() => setSimResult(null)}
          onQuickFix={handleQuickFixSimulation}
          onViewLogs={() => {
            setSimResult(null);
            setActiveTab('logs');
          }}
        />
      )}
    </div>
  );
}
