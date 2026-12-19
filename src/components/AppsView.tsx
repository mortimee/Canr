import { useMemo, useState } from 'react';
import {
  Search,
  ExternalLink,
  Plus,
  Lock,
  Trash2,
} from 'lucide-react';
import { AppFilter, AppPermissionOverride, AuditedApp } from '../types';
import { isProtectedPackage, sortAuditedApps } from '../data/appsCatalog';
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
  { id: 'flagged', label: 'FSI / Overlay Capable' },
  { id: 'all', label: 'All Apps' },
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
  const [filter, setFilter] = useState<AppFilter>('flagged');

  const sortedApps = useMemo(() => sortAuditedApps(apps), [apps]);

  const counts = useMemo(() => {
    const flagged = sortedApps.filter(
      (a) =>
        !isProtectedPackage(a.packageName) &&
        (a.requestsFullScreenIntent || a.requestsOverlay),
    ).length;
    const all = sortedApps.length;
    const blocked = sortedApps.filter((a) =>
      blockedPackages.includes(a.packageName),
    ).length;
    const protectedCount = sortedApps.filter((a) =>
      isProtectedPackage(a.packageName),
    ).length;
    return { flagged, all, blocked, protected: protectedCount };
  }, [sortedApps, blockedPackages]);

  const filteredApps = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return sortedApps.filter((app) => {
      const protectedPkg = isProtectedPackage(app.packageName);
      const isFlagged =
        app.requestsFullScreenIntent || app.requestsOverlay;
      const isBlocked = blockedPackages.includes(app.packageName);

      if (filter === 'flagged' && (protectedPkg || !isFlagged)) return false;
      if (filter === 'blocked' && !isBlocked) return false;
      if (filter === 'protected' && !protectedPkg) return false;

      if (!trimmed) return true;
      return (
        app.appName.toLowerCase().includes(trimmed) ||
        app.packageName.toLowerCase().includes(trimmed)
      );
    });
  }, [sortedApps, query, filter, blockedPackages]);

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search apps or package name"
            aria-label="Search apps"
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
          />
        </div>

        <button
          type="button"
          onClick={onOpenAddApp}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          Add App
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1 w-fit">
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
            const protectedPkg = isProtectedPackage(app.packageName);
            const isBlocked = blockedPackages.includes(app.packageName);
            const override = permissionOverrides[app.packageName];
            const fsiAllowed = override?.fsiAllowed ?? app.requestsFullScreenIntent;
            const overlayAllowed = override?.overlayAllowed ?? app.requestsOverlay;

            const capabilityParts: string[] = [];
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
            if (app.isSystemApp) {
              capabilityParts.push('System app');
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
                  </div>

                  <p className="mt-1 text-xs text-slate-500">
                    {capabilityParts.join(' · ')}
                  </p>

                  {(app.requestsFullScreenIntent || app.requestsOverlay || app.isCustom) && (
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
                  {protectedPkg ? (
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
