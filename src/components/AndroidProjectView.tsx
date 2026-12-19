import { useMemo, useState } from 'react';
import JSZip from 'jszip';
import { Check, Copy, Download, FileCode2, FolderArchive } from 'lucide-react';
import {
  ANDROID_PROJECT_FILES,
  buildGeneratorScript,
} from '../data/androidProject';

export function AndroidProjectView() {
  const [selectedPath, setSelectedPath] = useState('README.md');
  const [copiedState, setCopiedState] = useState<'none' | 'file' | 'script'>('none');
  const [isZipping, setIsZipping] = useState(false);

  const selectedFile = useMemo(
    () =>
      ANDROID_PROJECT_FILES.find((file) => file.path === selectedPath) ??
      ANDROID_PROJECT_FILES[0],
    [selectedPath],
  );

  const triggerCopied = (state: 'file' | 'script') => {
    setCopiedState(state);
    window.setTimeout(() => setCopiedState('none'), 1800);
  };

  const handleCopyFile = async () => {
    try {
      await navigator.clipboard.writeText(selectedFile.content);
      triggerCopied('file');
    } catch {
      // Clipboard may be unavailable in some iframe contexts
    }
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(buildGeneratorScript());
      triggerCopied('script');
    } catch {
      // Ignore clipboard restriction
    }
  };

  const handleDownloadZip = async () => {
    if (isZipping) return;
    setIsZipping(true);
    try {
      const zip = new JSZip();
      const root = zip.folder('AlertShield');
      if (root) {
        for (const file of ANDROID_PROJECT_FILES) {
          root.file(file.path, file.content);
        }
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'AlertShield-Android.zip';
      link.click();
      URL.revokeObjectURL(url);
    } finally {
      setIsZipping(false);
    }
  };

  const handleDownloadScript = () => {
    const script = buildGeneratorScript();
    const blob = new Blob([script], { type: 'text/x-shellscript' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'generate_alertshield.sh';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Complete Android Studio Project
            </h3>
            <p className="mt-1 text-sm text-slate-700 max-w-2xl">
              Download the rebuilt v1.1 native Kotlin &amp; Compose project with screen activity control,{' '}
              <span className="font-mono text-xs text-slate-900">SYSTEM_ALERT_WINDOW</span>,{' '}
              <span className="font-mono text-xs text-slate-900">WRITE_SETTINGS</span>, lock-screen launch, and Anti-Spy hardening ({' '}
              <span className="font-mono text-xs text-slate-900">FLAG_SECURE</span>,{' '}
              <span className="font-mono text-xs text-slate-900">HIDE_OVERLAY_WINDOWS</span>, and backup exclusion).
            </p>
            <p className="mt-2 text-xs text-slate-600 tabular-nums">
              {ANDROID_PROJECT_FILES.length} files · v1.1 · Min SDK 26 · Target SDK 35 · Gradle 8.9
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={isZipping}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <FolderArchive className="h-4 w-4" />
              {isZipping ? 'Preparing ZIP…' : 'Download Project (.zip)'}
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-teal-200/70 pt-4 text-xs text-slate-700">
          <button
            type="button"
            onClick={handleDownloadScript}
            className="inline-flex items-center gap-1.5 font-medium text-teal-800 hover:underline whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Download bash script (.sh)
          </button>
          <button
            type="button"
            onClick={handleCopyScript}
            className="inline-flex items-center gap-1.5 font-medium text-teal-800 hover:underline whitespace-nowrap shrink-0"
          >
            {copiedState === 'script' ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedState === 'script' ? 'Script copied' : 'Copy full bash script'}
          </button>
        </div>
      </div>

      {/* Build steps */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-sm font-semibold text-slate-900">
            01. Build with Android Studio
          </div>
          <p className="mt-1.5 text-sm text-slate-600">
            Extract <span className="font-mono text-xs text-slate-800">AlertShield-Android.zip</span>, open the folder in Android Studio, let Gradle sync finish, then select <span className="font-medium text-slate-800">Build → Build APK(s)</span>.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-sm font-semibold text-slate-900">
            02. Build APK on GitHub Actions
          </div>
          <p className="mt-1.5 text-sm text-slate-600">
            Push the extracted folder to a GitHub repository. The included <span className="font-mono text-xs text-slate-800">.github/workflows/build-apk.yml</span> compiles <span className="font-mono text-xs text-slate-800">app-debug.apk</span> automatically in the Actions tab.
          </p>
        </div>
      </div>

      {/* File Browser & Viewer */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-2 lg:col-span-4 max-h-[600px] overflow-y-auto">
          <div className="px-3 py-2 text-xs font-medium text-slate-500">
            Project Files ({ANDROID_PROJECT_FILES.length})
          </div>
          <div className="space-y-0.5">
            {ANDROID_PROJECT_FILES.map((file) => {
              const active = file.path === selectedFile.path;
              const shortName = file.path.split('/').pop() ?? file.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`flex w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left transition-colors ${
                    active
                      ? 'bg-teal-50 text-teal-900'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <FileCode2
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      active ? 'text-teal-700' : 'text-slate-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-medium truncate">{shortName}</div>
                    <div className="font-mono text-[11px] text-slate-400 truncate">
                      {file.path}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-[#0F172A] lg:col-span-8">
          <div className="flex items-center justify-between gap-4 border-b border-slate-800 px-4 py-3">
            <span className="font-mono text-xs text-slate-300 truncate">
              {selectedFile.path}
            </span>
            <button
              type="button"
              onClick={handleCopyFile}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              {copiedState === 'file' ? (
                <Check className="h-3.5 w-3.5 text-teal-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedState === 'file' ? 'Copied' : 'Copy File'}
            </button>
          </div>
          <pre className="max-h-[550px] overflow-auto p-4 font-mono text-xs leading-relaxed text-slate-200">
            <code>{selectedFile.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
