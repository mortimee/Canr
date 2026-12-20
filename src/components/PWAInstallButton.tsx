import React, { useState } from 'react';
import { DownloadCloud, Smartphone, X, CheckCircle } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'header' | 'sidebar' | 'banner' }> = ({
  variant = 'header',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // If already installed in standalone mode, hide
  if (isInstalled) {
    return null;
  }

  const handleAction = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  const buttonClass =
    variant === 'header'
      ? 'inline-flex items-center gap-1.5 rounded-lg border border-teal-600/30 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-100 hover:border-teal-600/50 whitespace-nowrap shrink-0'
      : variant === 'sidebar'
        ? 'flex w-full items-center justify-between rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-medium text-teal-900 transition-colors hover:bg-teal-100'
        : 'inline-flex items-center gap-2 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-800 shadow-sm';

  return (
    <>
      <button
        type="button"
        onClick={handleAction}
        aria-label="Install AlertShield App"
        className={buttonClass}
      >
        <span className="flex items-center gap-1.5">
          <DownloadCloud className="h-3.5 w-3.5 text-teal-700 shrink-0" />
          <span>{isInstallable ? 'Install PWA' : 'Install App'}</span>
        </span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="animate-slide-up w-full max-w-sm rounded-xl border border-slate-200 bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                  <Smartphone className="h-4.5 w-4.5" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Install AlertShield PWA
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3.5 space-y-2.5 text-xs text-slate-600 leading-relaxed">
              {isIOS ? (
                <>
                  <p className="font-medium text-slate-800">
                    On iPhone / iPad (Safari):
                  </p>
                  <ol className="list-decimal list-inside space-y-1 pl-1">
                    <li>Tap the <strong>Share</strong> button in Safari toolbar.</li>
                    <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                    <li>Tap <strong>Add</strong> in the top right corner.</li>
                  </ol>
                </>
              ) : (
                <>
                  <p className="font-medium text-slate-800">
                    On Android &amp; Chrome / Edge:
                  </p>
                  <ol className="list-decimal list-inside space-y-1 pl-1">
                    <li>Tap the <strong>⋮ (menu)</strong> button in your browser.</li>
                    <li>Select <strong>Install app</strong> or <strong>Add to Home Screen</strong>.</li>
                    <li>Launch AlertShield directly from your app drawer.</li>
                  </ol>
                </>
              )}
              <div className="flex items-center gap-2 rounded-lg bg-teal-50/70 p-2.5 text-teal-900 font-medium text-[11px]">
                <CheckCircle className="h-4 w-4 text-teal-700 shrink-0" />
                <span>Works offline and launches as a standalone app!</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full rounded-lg bg-slate-900 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
