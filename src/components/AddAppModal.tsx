import { useState } from 'react';
import { X } from 'lucide-react';
import { AuditedApp } from '../types';
import { isProtectedPackage } from '../data/appsCatalog';

interface AddAppModalProps {
  existingPackages: string[];
  onClose: () => void;
  onAdd: (app: AuditedApp, blockImmediately: boolean) => void;
}

export function AddAppModal({
  existingPackages,
  onClose,
  onAdd,
}: AddAppModalProps) {
  const [appName, setAppName] = useState('');
  const [packageName, setPackageName] = useState('');
  const [hasFsi, setHasFsi] = useState(true);
  const [hasOverlay, setHasOverlay] = useState(true);
  const [isSystem, setIsSystem] = useState(true);
  const [blockNow, setBlockNow] = useState(true);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = appName.trim();
    const cleanPkg = packageName.trim();

    if (!cleanName) {
      setError('Enter an app display name.');
      return;
    }
    if (!/^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/.test(cleanPkg)) {
      setError('Enter a valid Android package name (e.g. com.vendor.deviceservice).');
      return;
    }
    if (existingPackages.includes(cleanPkg)) {
      setError('That package is already in the list.');
      return;
    }
    if (isProtectedPackage(cleanPkg)) {
      setError('That package is a protected system component and cannot be added.');
      return;
    }

    onAdd(
      {
        appName: cleanName,
        packageName: cleanPkg,
        requestsFullScreenIntent: hasFsi,
        requestsOverlay: hasOverlay,
        isSystemApp: isSystem,
        isCustom: true,
        note: 'Manually added to the AlertShield audit list.',
      },
      blockNow,
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-app-title"
      onClick={onClose}
    >
      <div
        className="animate-slide-up w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h3 id="add-app-title" className="text-base font-semibold text-slate-900">
            Add App to Audit List
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          <div>
            <label
              htmlFor="add-app-name"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              App name
            </label>
            <input
              id="add-app-name"
              type="text"
              value={appName}
              onChange={(e) => {
                setAppName(e.target.value);
                setError('');
              }}
              placeholder="e.g. OEM Device Service"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
            />
          </div>

          <div>
            <label
              htmlFor="add-app-pkg"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              Package name
            </label>
            <input
              id="add-app-pkg"
              type="text"
              value={packageName}
              onChange={(e) => {
                setPackageName(e.target.value);
                setError('');
              }}
              placeholder="e.g. com.vendor.deviceservice"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
            />
          </div>

          <div className="space-y-2.5 pt-1">
            <label className="flex items-center gap-2.5 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={hasFsi}
                onChange={(e) => setHasFsi(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-teal-700"
              />
              Requests full-screen intent permission
            </label>
            <label className="flex items-center gap-2.5 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={hasOverlay}
                onChange={(e) => setHasOverlay(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-teal-700"
              />
              Requests overlay window permission
            </label>
            <label className="flex items-center gap-2.5 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={isSystem}
                onChange={(e) => setIsSystem(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-teal-700"
              />
              Mark as system app
            </label>
            <label className="flex items-center gap-2.5 border-t border-slate-100 pt-2.5 text-sm font-medium text-slate-900">
              <input
                type="checkbox"
                checked={blockNow}
                onChange={(e) => setBlockNow(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-teal-700"
              />
              Block fullscreen alerts immediately
            </label>
          </div>

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
            >
              Add App
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
