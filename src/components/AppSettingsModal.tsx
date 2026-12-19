import { X, Lock } from 'lucide-react';
import { AppPermissionOverride, AuditedApp } from '../types';
import { isProtectedPackage } from '../data/appsCatalog';
import { ToggleSwitch } from './ToggleSwitch';

interface AppSettingsModalProps {
  app: AuditedApp;
  focus: 'fsi' | 'overlay' | 'info';
  isBlocked: boolean;
  override?: AppPermissionOverride;
  onClose: () => void;
  onToggleBlock: (packageName: string) => void;
  onUpdateOverride: (packageName: string, next: AppPermissionOverride) => void;
}

export function AppSettingsModal({
  app,
  focus,
  isBlocked,
  override,
  onClose,
  onToggleBlock,
  onUpdateOverride,
}: AppSettingsModalProps) {
  const protectedPkg = isProtectedPackage(app.packageName);
  const fsiAllowed = override?.fsiAllowed ?? app.requestsFullScreenIntent;
  const overlayAllowed = override?.overlayAllowed ?? app.requestsOverlay;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-settings-title"
      onClick={onClose}
    >
      <div
        className="animate-slide-up w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="min-w-0">
            <h3
              id="app-settings-title"
              className="text-base font-semibold text-slate-900 truncate"
            >
              {app.appName}
            </h3>
            <p className="mt-0.5 font-mono text-xs text-slate-500 break-all">
              {app.packageName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 px-6 py-5">
          {app.note && (
            <p className="text-sm text-slate-600">{app.note}</p>
          )}

          <div className="divide-y divide-slate-200 rounded-lg border border-slate-200">
            {app.requestsFullScreenIntent && (
              <div
                className={`flex items-center justify-between gap-4 p-4 ${
                  focus === 'fsi' ? 'bg-teal-50/60' : 'bg-white'
                }`}
              >
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    Full-screen notifications
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                    USE_FULL_SCREEN_INTENT
                  </div>
                </div>
                <ToggleSwitch
                  checked={fsiAllowed}
                  onChange={(next) =>
                    onUpdateOverride(app.packageName, {
                      ...override,
                      fsiAllowed: next,
                    })
                  }
                  label={`Allow full-screen notifications for ${app.appName}`}
                />
              </div>
            )}

            {app.requestsOverlay && (
              <div
                className={`flex items-center justify-between gap-4 p-4 ${
                  focus === 'overlay' ? 'bg-teal-50/60' : 'bg-white'
                }`}
              >
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    Display over other apps
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                    SYSTEM_ALERT_WINDOW
                  </div>
                </div>
                <ToggleSwitch
                  checked={overlayAllowed}
                  onChange={(next) =>
                    onUpdateOverride(app.packageName, {
                      ...override,
                      overlayAllowed: next,
                    })
                  }
                  label={`Allow display over other apps for ${app.appName}`}
                />
              </div>
            )}

            <div className="flex items-center justify-between gap-4 p-4 bg-white">
              <div>
                <div className="text-sm font-medium text-slate-900">
                  AlertShield block rule
                </div>
                <div className="mt-0.5 text-xs text-slate-500">
                  {protectedPkg
                    ? 'Protected system package cannot be blocked.'
                    : 'Automatically suppress full-screen alerts and overlays.'}
                </div>
              </div>
              {protectedPkg ? (
                <div className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                  <Lock className="h-3.5 w-3.5" />
                  Protected
                </div>
              ) : (
                <ToggleSwitch
                  checked={isBlocked}
                  onChange={() => onToggleBlock(app.packageName)}
                  label={`Block ${app.appName} in AlertShield`}
                />
              )}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{app.isSystemApp ? 'System app' : 'User-installed app'}</span>
            {app.versionName && (
              <span className="font-mono tabular-nums">Version {app.versionName}</span>
            )}
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-200 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
