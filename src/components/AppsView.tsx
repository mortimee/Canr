import { useMemo, useState } from 'react';
import {
  Search,
  ExternalLink,
  Plus,
  Lock,
  Trash2,
  Cpu,
  Hash,
} from 'lucide-react';
import { AppFilter, AppPermissionOverride, AuditedApp } from '../types';
import {
  isKernelOrCoreEntry,
  isProtectedPackage,
  isSamsungPackage,
  resolveUidLabel,
  sortAuditedApps,
} from '../data/appsCatalog';
import { ToggleSwitch } from './ToggleSwitch';

interface AppsViewProps {
  apps: AuditedApp[];
  blockedPackages: string[];
  permissionOverrides: Record<string, AppPermissionOverride>;
  onToggleBlock: (packageName: string) => void;
  onOpenSettings: (app: AuditedApp, focus: 'fsi' | 'overlay' | 'info') => void;
  onOpenAddApp: () => void;
  onRemoveCustomApp: (packageName: string) => void;
}

const FILTERS: { id: AppFilter; label: string }[] = [
  { id: 'all', label: 'All Apps' },
  { id: 'system', label: 'System & UIDs' },
  { id: 'samsung', label: 'Samsung' },
  { id: 'kernel', label: 'Kernel & Core' },
  { id: 'flagged', label: 'FSI / Overlay' },
  { id: 'blocked', label: 'Blocked' },
  { id: 'protected', label: 'Protected' },
];

export function AppsView({
  apps,
  blockedPackages,
  permissionOverrides,
  onToggleBlock,
  onOpenSettings,
  onOpenAddApp,
  onRemoveCustomApp,
}: AppsViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<AppFilter>('all');
  const [showUids, setShowUids] = useState(true);
  const [sortByUid, setSortByUid] = useState(false);

  const sortedApps = useMemo(
    () => sortAuditedApps(apps, sortByUid),
    [apps, sortByUid],
  );

  const counts = useMemo(() => {
    return {
      all: sortedApps.length,
      system: sortedApps.filter((a) => a.isSystemApp).length,
      samsung: sortedApps.filter(
        (a) => a.vendor === 'samsung' || isSamsungPackage(a.packageName),
      ).length,
      kernel: sortedApps.filter((a) => isKernelOrCoreEntry(a)).length,
      flagged: sortedApps.filter(
        (a) =>
          !isProtectedPackage(a.packageName) &&
          (a.requestsFullScreenIntent || a.requestsOverlay),
      ).length,
      blocked: sortedApps.filter((a) =>
        blockedPackages.includes(a.packageName),
      ).length,
      protected: sortedApps.filter((a) => isProtectedPackage(a.packageName))
        .length,
    };
  }, [sortedApps, blockedPackages]);

  const filteredApps = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return sortedApps.filter((app) => {
      const protectedPkg = isProtectedPackage(app.packageName);
      const isKernel = isKernelOrCoreEntry(app);
      const isSamsung =
        app.vendor === 'samsung' || isSamsungPackage(app.packageName);
      const isFlagged = app.requestsFullScreenIntent || app.requestsOverlay;
      const isBlocked = blockedPackages.includes(app.packageName);

      if (filter === 'system' && !app.isSystemApp) return false;
      if (filter === 'samsung' && !isSamsung) return false;
      if (filter === 'kernel' && !isKernel) return false;
      if (filter === 'flagged' && (protectedPkg || !isFlagged)) return false;
      if (filter === 'blocked' && !isBlocked) return false;
      if (filter === 'protected' && !protectedPkg) return false;

      if (!trimmed) return true;
      const uidText =
        typeof app.uid === 'number'
          ? `uid ${app.uid} ${app.uidLabel ?? resolveUidLabel(app.uid, isKernel)}`
          : '';
      return (
        app.appName.toLowerCase().includes(trimmed) ||
        app.packageName.toLowerCase().includes(trimmed) ||
        uidText.toLowerCase().includes(trimmed)
      );
    });
  }, [sortedApps, query, filter, blockedPackages]);

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search app, package, Samsung, KG Agent, or UID"
            aria-label="Search apps"
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowUids((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              showUids
                ? 'border-teal-700 bg-teal-50 text-teal-800'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Hash className="h-3.5 w-3.5" />
            {showUids ? 'UIDs Shown' : 'Show UIDs'}
          </button>

          <button
            type="button"
            onClick={() => setSortByUid((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              sortByUid
                ? 'border-teal-700 bg-teal-50 text-teal-800'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Cpu className="h-3.5 w-3.5" />
            Sort by UID
          </button>

          <button
            type="button"
            onClick={onOpenAddApp}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Add App
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1 w-fit max-w-full">
        {FILTERS.map((item) => {
          const active = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                active
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label} ({counts[item.id]})
            </button>
          );
        })}
      </div>

      <p className="text-xs text-slate-500">
        On Android, AlertShield reads every installed system and Samsung package (including KG Agent) plus live UIDs directly from <span className="font-mono text-slate-700">PackageManager</span>. Kernel &amp; core Linux UIDs (<span className="font-mono text-slate-700">UID 0–2000</span>) are listed as read-only on non-rooted devices.
      </p>

      {/* App List */}
      {filteredApps.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-900">No matching apps</p>
          <p className="mt-1 text-sm text-slate-500">
            {query
              ? `No apps matched "${query}" in this filter.`
              : 'No apps currently fall under this filter.'}
          </p>
          {(query || filter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFilter('all');
              }}
              className="mt-4 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Show all apps
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {filteredApps.map((app) => {
            const isKernel = isKernelOrCoreEntry(app);
            const protectedPkg = isProtectedPackage(app.packageName);
            const isSamsung =
              app.vendor === 'samsung' || isSamsungPackage(app.packageName);
            const isBlocked = blockedPackages.includes(app.packageName);
            const override = permissionOverrides[app.packageName];
            const fsiAllowed = override?.fsiAllowed ?? app.requestsFullScreenIntent;
            const overlayAllowed = override?.overlayAllowed ?? app.requestsOverlay;
            const uidLabel = app.uidLabel ?? resolveUidLabel(app.uid, isKernel);

            const capabilityParts: string[] = [];
            if (isKernel) {
              capabilityParts.push('Kernel / OS UID (read-only)');
            } else if (isSamsung) {
              capabilityParts.push('Samsung system app');
            } else if (app.isSystemApp) {
              capabilityParts.push('System app');
            }
            if (app.requestsFullScreenIntent) {
              capabilityParts.push(
                fsiAllowed ? 'Full-screen intent allowed' : 'Full-screen intent denied',
              );
            }
            if (app.requestsOverlay) {
              capabilityParts.push(
                overlayAllowed ? 'Overlay allowed' : 'Overlay denied',
              );
            }
            if (app.isCustom) {
              capabilityParts.push('Added manually');
            }
            if (capabilityParts.length === 0) {
              capabilityParts.push('No intrusive permissions requested');
            }

            return (
              <div
                key={app.packageName}
                className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <h4 className="text-sm font-semibold text-slate-900">
                      {app.appName}
                    </h4>
                    <span className="font-mono text-xs text-slate-500 break-all">
                      {app.packageName}
                    </span>
                    {showUids && (
                      <span className="font-mono text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 px-1.5 py-0.5 rounded tabular-nums">
                        UID {typeof app.uid === 'number' ? app.uid : 'auto'} · {uidLabel}
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-xs text-slate-500">
                    {capabilityParts.join(' · ')}
                  </p>

                  {!isKernel &&
                    (app.requestsFullScreenIntent || app.requestsOverlay || app.isCustom) && (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {app.requestsFullScreenIntent && (
                          <button
                            type="button"
                            onClick={() => onOpenSettings(app, 'fsi')}
                            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
                          >
                            FSI Settings
                            <ExternalLink className="h-3 w-3 text-slate-400" />
                          </button>
                        )}
                        {app.requestsOverlay && (
                          <button
                            type="button"
                            onClick={() => onOpenSettings(app, 'overlay')}
                            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
                          >
                            Overlay Settings
                            <ExternalLink className="h-3 w-3 text-slate-400" />
                          </button>
                        )}
                        {app.isCustom && (
                          <button
                            type="button"
                            onClick={() => onRemoveCustomApp(app.packageName)}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700 whitespace-nowrap shrink-0"
                          >
                            <Trash2 className="h-3 w-3" />
                            Remove
                          </button>
                        )}
                      </div>
                    )}
                </div>

                <div className="flex shrink-0 items-center justify-between gap-4 border-t border-slate-100 pt-3 lg:border-t-0 lg:pt-0">
                  {isKernel ? (
                    <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                      <Cpu className="h-3.5 w-3.5" />
                      <span>Read-only (OS)</span>
                    </div>
                  ) : protectedPkg ? (
                    <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                      <Lock className="h-3.5 w-3.5" />
                      <span>Protected</span>
                    </div>
                  ) : (
                    <>
                      <span
                        className={`text-xs font-medium ${
                          isBlocked ? 'text-teal-700' : 'text-slate-500'
                        }`}
                      >
                        {isBlocked ? 'Blocked' : 'Allowed'}
                      </span>
                      <ToggleSwitch
                        checked={isBlocked}
                        onChange={() => onToggleBlock(app.packageName)}
                        label={`Block alerts from ${app.appName}`}
                      />
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
