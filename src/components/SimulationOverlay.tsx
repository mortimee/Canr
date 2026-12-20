import { CheckCircle2, AlertTriangle, X, Smartphone } from 'lucide-react';
import { SimulationResult } from '../types';
import { formatTime } from '../data/appsCatalog';

interface SimulationOverlayProps {
  result: SimulationResult;
  onClose: () => void;
  onQuickFix: (result: SimulationResult) => void;
  onViewLogs: () => void;
}

export function SimulationOverlay({
  result,
  onClose,
  onQuickFix,
  onViewLogs,
}: SimulationOverlayProps) {
  const showQuickFix =
    !result.intercepted &&
    result.actionHint &&
    result.actionHint !== 'protected' &&
    result.actionHint !== 'launcher';

  const quickFixLabel =
    result.actionHint === 'enable-shield'
      ? 'Turn On Shield'
      : result.actionHint === 'enable-notif'
        ? 'Enable Notification Guard'
        : result.actionHint === 'enable-access'
          ? 'Enable Screen Guard'
          : result.actionHint === 'enable-antispy'
            ? 'Enable Anti-Spy Shield'
            : result.actionHint === 'enable-standby'
              ? 'Enable Standby Service'
              : result.actionHint === 'enable-highos'
                ? 'Enable High-OS Enforcement'
                : result.actionHint === 'block-app'
                  ? `Block ${result.app.appName}`
                  : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sim-result-title"
      onClick={onClose}
    >
      <div
        className="animate-slide-up w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Result Header */}
        <div
          className={`flex items-start justify-between gap-3 px-6 py-4 ${
            result.intercepted
              ? 'bg-teal-700 text-white'
              : 'bg-amber-600 text-white'
          }`}
        >
          <div className="flex items-start gap-3">
            {result.intercepted ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
            ) : (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            )}
            <div>
              <h3 id="sim-result-title" className="text-base font-semibold">
                {result.intercepted ? 'Alert Intercepted' : 'Alert Allowed Through'}
              </h3>
              <p className="mt-0.5 text-xs text-white/90 tabular-nums">
                {result.type} · {formatTime(result.timestamp)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close simulation"
            className="rounded-lg p-1 text-white/80 transition-colors hover:bg-white/15 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mock Device Screen Preview */}
        <div className="bg-slate-100 p-5">
          <div className="mx-auto max-w-xs overflow-hidden rounded-2xl border border-slate-300 bg-slate-900 p-3 shadow-sm">
            <div className="mb-2 flex items-center justify-between px-1 text-[10px] text-slate-400 font-mono">
              <span>{formatTime(result.timestamp).slice(0, 5)}</span>
              <span className="inline-flex items-center gap-1">
                <Smartphone className="h-3 w-3" />
                Preview
              </span>
            </div>

            {result.intercepted ? (
              <div className="flex flex-col items-center justify-center rounded-xl bg-slate-800 px-4 py-8 text-center">
                <CheckCircle2 className="h-8 w-8 text-teal-400" />
                <p className="mt-2.5 text-sm font-medium text-white">
                  Screen kept clear
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Suppressed alert from {result.app.appName}
                </p>
              </div>
            ) : (
              <div className="rounded-xl bg-white p-4 text-left">
                <div className="text-[11px] font-medium text-amber-700">
                  {result.type}
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-900">
                  {result.app.appName}
                </div>
                <p className="mt-1 text-xs text-slate-600">{result.detail}</p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 rounded-md bg-slate-900 py-1.5 text-xs font-medium text-white"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Explanation */}
        <div className="space-y-4 px-6 py-4">
          <p className="text-sm text-slate-700">{result.reason}</p>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {result.intercepted && (
              <button
                type="button"
                onClick={onViewLogs}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                View in Logs
              </button>
            )}
            {showQuickFix && (
              <button
                type="button"
                onClick={() => onQuickFix(result)}
                className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800"
              >
                {quickFixLabel}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
