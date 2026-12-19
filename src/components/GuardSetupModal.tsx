import { X, Shield } from 'lucide-react';

interface GuardSetupModalProps {
  guard: 'notif' | 'access';
  onClose: () => void;
  onConfirmEnable: () => void;
}

export function GuardSetupModal({
  guard,
  onClose,
  onConfirmEnable,
}: GuardSetupModalProps) {
  const isNotif = guard === 'notif';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guard-setup-title"
      onClick={onClose}
    >
      <div
        className="animate-slide-up w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <Shield className="h-5 w-5" />
            </div>
            <h3 id="guard-setup-title" className="text-base font-semibold text-slate-900">
              {isNotif ? 'Enable Notification Guard' : 'Enable Screen & Overlay Guard'}
            </h3>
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

        <div className="space-y-4 px-6 py-5 text-sm text-slate-600">
          {isNotif ? (
            <>
              <p>
                Grants <span className="font-mono text-xs text-slate-800">AlertNotificationInterceptor</span> access to inspect posted notifications.
              </p>
              <p>
                When a blocked package posts a notification carrying a{' '}
                <span className="font-mono text-xs text-slate-800">fullScreenIntent</span>, it is cancelled immediately and recorded in your local log.
              </p>
              <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                Android path: Settings &rarr; Apps &rarr; Special app access &rarr; Notification read, reply &amp; control
              </p>
            </>
          ) : (
            <>
              <p>
                Grants <span className="font-mono text-xs text-slate-800">AlertGuardAccessibilityService</span> permission to detect fullscreen overlay windows and unexpected activity takeovers.
              </p>
              <p>
                Only blocked apps are dismissed using <span className="font-mono text-xs text-slate-800">GLOBAL_ACTION_BACK</span>. Protected system apps such as Phone, Clock, and System UI are skipped.
              </p>
              <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                Android path: Settings &rarr; Accessibility &rarr; AlertShield Screen Guard
              </p>
            </>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Not Now
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirmEnable();
              onClose();
            }}
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            Allow &amp; Enable
          </button>
        </div>
      </div>
    </div>
  );
}
