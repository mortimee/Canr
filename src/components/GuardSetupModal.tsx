import { X, Shield } from 'lucide-react';
import { GuardSetupId } from '../types';

interface GuardSetupModalProps {
  guard: GuardSetupId;
  onClose: () => void;
  onConfirmEnable: () => void;
}

const GUARD_COPY: Record<
  GuardSetupId,
  { title: string; paragraphs: { before: string; code?: string; after?: string }[]; path: string }
> = {
  notif: {
    title: 'Enable Notification Guard',
    paragraphs: [
      {
        before: 'Grants ',
        code: 'AlertNotificationInterceptor',
        after: ' access to inspect posted notifications.',
      },
      {
        before: 'When a blocked package posts a notification carrying a ',
        code: 'fullScreenIntent',
        after: ', it is cancelled immediately and recorded in your local log.',
      },
    ],
    path: 'Android path: Settings → Apps → Special app access → Notification read, reply & control',
  },
  access: {
    title: 'Enable Screen & Overlay Guard',
    paragraphs: [
      {
        before: 'Grants ',
        code: 'AlertGuardAccessibilityService',
        after: ' permission to manage screen activity, detect fullscreen overlay windows, and intercept unexpected takeovers.',
      },
      {
        before: 'Only blocked or intrusive overlays are dismissed using ',
        code: 'GLOBAL_ACTION_BACK',
        after: '. Protected system apps such as Phone, Clock, and System UI are skipped.',
      },
    ],
    path: 'Android path: Settings → Accessibility → AlertShield Screen Guard',
  },
  overlay: {
    title: 'Allow Display Over Other Apps',
    paragraphs: [
      {
        before: 'Grants ',
        code: 'SYSTEM_ALERT_WINDOW',
        after: ' so AlertShield can display protective controls and indicators on top of other active apps.',
      },
      {
        before: 'Checked live inside ',
        code: 'PermissionAuditor.canDrawOverlays()',
        after: ' whenever you return to the app.',
      },
    ],
    path: 'Android path: Settings → Apps → Special app access → Display over other apps → AlertShield',
  },
  writeSettings: {
    title: 'Allow Modify System Settings',
    paragraphs: [
      {
        before: 'Grants ',
        code: 'WRITE_SETTINGS',
        after: ' so AlertShield can read and adjust supported system preferences such as screen-off timeout.',
      },
      {
        before: 'Enforced through ',
        code: 'Settings.System.canWrite()',
        after: ' and can be revoked at any time from system settings.',
      },
    ],
    path: 'Android path: Settings → Apps → Special app access → Modify system settings → AlertShield',
  },
  usage: {
    title: 'Allow Screen Activity Control',
    paragraphs: [
      {
        before: 'Grants ',
        code: 'PACKAGE_USAGE_STATS',
        after: ' (Usage Access) so AlertShield can audit foreground screen activity alongside Accessibility Guard.',
      },
      {
        before: 'Checked via ',
        code: 'AppOpsManager.OPSTR_GET_USAGE_STATS',
        after: ' and processed strictly on-device.',
      },
    ],
    path: 'Android path: Settings → Apps → Special app access → Usage access → AlertShield',
  },
};

export function GuardSetupModal({
  guard,
  onClose,
  onConfirmEnable,
}: GuardSetupModalProps) {
  const copy = GUARD_COPY[guard];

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
              {copy.title}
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
          {copy.paragraphs.map((p, idx) => (
            <p key={idx}>
              {p.before}
              {p.code && (
                <span className="font-mono text-xs text-slate-800">{p.code}</span>
              )}
              {p.after}
            </p>
          ))}
          <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
            {copy.path}
          </p>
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
