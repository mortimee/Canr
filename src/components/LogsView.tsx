import { useMemo, useState } from 'react';
import { Download, Search, Trash2 } from 'lucide-react';
import { AlertType, BlockedEvent } from '../types';
import { formatDateTime } from '../data/appsCatalog';

interface LogsViewProps {
  logs: BlockedEvent[];
  onClearLogs: () => void;
  onGoToSimulator: () => void;
}

type LogTypeFilter = 'all' | AlertType;

const LOG_FILTERS: { id: LogTypeFilter; label: string }[] = [
  { id: 'all', label: 'All Types' },
  { id: 'Full-Screen Notification', label: 'Notifications' },
  { id: 'Fullscreen Overlay', label: 'Overlays' },
  { id: 'Screen Takeover', label: 'Takeovers' },
  { id: 'Activity Spy Attempt', label: 'Spy Attempts' },
];

export function LogsView({ logs, onClearLogs, onGoToSimulator }: LogsViewProps) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<LogTypeFilter>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  const filteredLogs = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return logs.filter((log) => {
      if (typeFilter !== 'all' && log.type !== typeFilter) return false;
      if (!trimmed) return true;
      return (
        log.appName.toLowerCase().includes(trimmed) ||
        log.packageName.toLowerCase().includes(trimmed) ||
        log.detail.toLowerCase().includes(trimmed) ||
        log.type.toLowerCase().includes(trimmed)
      );
    });
  }, [logs, query, typeFilter]);

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(logs, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'alertshield-logs.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter logs by app or detail"
            aria-label="Filter logs"
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {logs.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON
              </button>

              {confirmClear ? (
                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearLogs();
                      setConfirmClear(false);
                    }}
                    className="rounded-lg bg-red-600 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-red-700 whitespace-nowrap shrink-0"
                  >
                    Confirm Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-red-50 hover:border-red-200 hover:text-red-700 whitespace-nowrap shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Type filter */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1 w-fit">
        {LOG_FILTERS.map((item) => {
          const active = typeFilter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTypeFilter(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {logs.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <p className="text-base font-semibold text-slate-900">
            No fullscreen alerts blocked yet.
          </p>
          <p className="mt-1.5 text-sm text-slate-500">
            Suppressed notifications, overlays, and sudden takeovers will appear here (up to the latest 100 events).
          </p>
          <button
            type="button"
            onClick={onGoToSimulator}
            className="mt-5 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800"
          >
            Run Test Alert
          </button>
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-900">No logs match your filters</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setTypeFilter('all');
            }}
            className="mt-3 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="px-5 py-3">App</th>
                <th className="px-4 py-3">Alert Type</th>
                <th className="px-4 py-3">Detail</th>
                <th className="px-5 py-3 text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-5 py-3.5 align-top">
                    <div className="font-medium text-slate-900">{log.appName}</div>
                    <div className="mt-0.5 font-mono text-xs text-slate-400">
                      {log.packageName}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-top text-xs font-medium text-teal-700 whitespace-nowrap">
                    {log.type}
                  </td>
                  <td className="px-4 py-3.5 align-top text-sm text-slate-600">
                    {log.detail}
                  </td>
                  <td className="px-5 py-3.5 align-top text-right font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums">
                    {formatDateTime(log.timestamp)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
