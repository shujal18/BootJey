import {
  Check,
  Copy,
  ExternalLink,
  FolderOpen,
  Monitor,
  Moon,
  RotateCcw,
  ShieldCheck,
  ShieldQuestion,
  Sun,
  Terminal,
  TriangleAlert,
} from "lucide-react";
import { useState } from "react";
import { Notice } from "../components/Notice";
import { PageHeader } from "../components/PageHeader";
import { StatusPill } from "../components/StatusPill";
import { cn } from "../lib/format";
import { links } from "../lib/links";
import * as api from "../lib/tauri";
import { useTheme, type ThemeMode } from "../lib/theme";
import { useDesktop } from "../state/DesktopContext";

const themeOptions: Array<{ mode: ThemeMode; title: string; Icon: typeof Sun }> = [
  { mode: "light", title: "Light", Icon: Sun },
  { mode: "dark", title: "Dark", Icon: Moon },
  { mode: "system", title: "System", Icon: Monitor },
];

function elevationHelp(platform: string | undefined): string {
  switch ((platform ?? "").toLowerCase()) {
    case "windows":
      return "Accept the UAC prompt that Windows shows when BootJey starts. If you declined it, quit and start the app again.";
    case "macos":
      return "Approve the administrator authorization dialog that macOS shows when BootJey starts. If you declined it, quit and start the app again.";
    case "linux":
      return "Approve the PolicyKit (pkexec) password dialog shown at launch, or start the app from a terminal with sudo. Regular users cannot write to /dev/sdX.";
    default:
      return "Restart the application and approve the administrator/root prompt before writing.";
  }
}

export function SettingsPage() {
  const { mode, setMode } = useTheme();
  const { appInfo, backendAvailable, verifyDefault, setVerifyDefault } = useDesktop();
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      window.setTimeout(() => setCopied(null), 1500);
    } catch {
      setError("Could not copy to the clipboard.");
    }
  };

  const open = async (url: string) => {
    setError(null);
    try {
      await api.openExternal(url);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not open the link.");
    }
  };

  const resetPreferences = () => {
    setMode("system");
    setVerifyDefault(true);
    setError(null);
  };

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Interface preferences and environment details. Safety checks are enforced in the Rust backend and are not configurable here."
      />

      {error && (
        <Notice tone="danger" className="mb-4">
          {error}
        </Notice>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Appearance</h2>
          <p className="mt-1 text-[12px] leading-5 text-slate-500 dark:text-slate-400">
            The theme is a local preference. It does not affect device handling.
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {themeOptions.map(({ mode: option, title, Icon }) => (
              <button
                key={option}
                type="button"
                onClick={() => setMode(option)}
                aria-pressed={mode === option}
                className={cn(
                  "flex flex-col items-center gap-2 rounded-xl border p-3 text-[12px] font-semibold transition",
                  mode === option
                    ? "border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300"
                    : "border-slate-200 text-slate-600 hover:border-slate-300 dark:border-white/10 dark:text-slate-300 dark:hover:border-white/20",
                )}
              >
                <Icon className="h-4 w-4" />
                {title}
              </button>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Writing defaults</h2>
          <p className="mt-1 text-[12px] leading-5 text-slate-500 dark:text-slate-400">
            Defaults for new write sessions. You can still change verification inside each session.
          </p>

          <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 dark:border-white/10">
            <input
              type="checkbox"
              checked={verifyDefault}
              onChange={(event) => setVerifyDefault(event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            />
            <span>
              <span className="block text-[13px] font-semibold text-slate-800 dark:text-slate-100">
                Verify writes by default
              </span>
              <span className="mt-0.5 block text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                Recommended. Reads the written region back and compares SHA-256 digests. Only a
                session-level checkbox can turn it off.
              </span>
            </span>
          </label>

          <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-[11px] leading-5 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              Device revalidation, typed confirmation, system-disk filtering, capacity checks, and
              path validation are <strong>always on</strong>. There is no setting to disable them.
            </p>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            {appInfo?.elevated ? (
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
            ) : (
              <ShieldQuestion className="h-4 w-4 text-amber-500" />
            )}
            Privileges
          </h2>
          <div className="mt-2 flex items-center gap-2">
            <StatusPill tone={appInfo?.elevated ? "success" : "warning"} dot>
              {appInfo ? (appInfo.elevated ? "Elevated" : "Not elevated") : "Unknown"}
            </StatusPill>
            {appInfo?.platform && <StatusPill>{appInfo.platform}</StatusPill>}
          </div>
          <p className="mt-3 text-[12px] leading-5 text-slate-500 dark:text-slate-400">
            {appInfo?.elevated
              ? "Raw device access is permitted for this session. The app does not drop privileges after a write; close it when you are done."
              : elevationHelp(appInfo?.platform)}
          </p>
          <p className="mt-2 text-[11px] leading-5 text-slate-400 dark:text-slate-500">
            BootJey asks the operating system for elevation at launch and never reads your password
            itself. It does not ship a separate privileged helper, so the whole process runs elevated
            while it is open.
          </p>
        </section>

        <section className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Files and updates</h2>
          <div className="mt-3 space-y-3 text-[11px]">
            <div>
              <p className="label">Application data</p>
              <div className="mt-1 flex items-center gap-2">
                <code className="min-w-0 flex-1 break-all rounded-lg bg-slate-100 px-2.5 py-2 font-mono text-slate-600 dark:bg-white/5 dark:text-slate-300">
                  {appInfo?.dataDir ?? "Not connected"}
                </code>
                <button
                  type="button"
                  className="btn-secondary h-8 shrink-0 px-2"
                  onClick={() => appInfo && void copy("dataDir", appInfo.dataDir)}
                  disabled={!appInfo}
                  title="Copy path"
                >
                  {copied === "dataDir" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
            <div>
              <p className="label">Log file</p>
              <div className="mt-1 flex items-center gap-2">
                <code className="min-w-0 flex-1 break-all rounded-lg bg-slate-100 px-2.5 py-2 font-mono text-slate-600 dark:bg-white/5 dark:text-slate-300">
                  {appInfo?.logPath ?? "Not connected"}
                </code>
                <button
                  type="button"
                  className="btn-secondary h-8 shrink-0 px-2"
                  onClick={() => appInfo && void copy("logPath", appInfo.logPath)}
                  disabled={!appInfo}
                  title="Copy path"
                >
                  {copied === "logPath" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => void open(links.releases)}
              disabled={!backendAvailable}
            >
              <ExternalLink className="h-4 w-4" /> Check for updates
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => void open(links.github)}
              disabled={!backendAvailable}
            >
              <FolderOpen className="h-4 w-4" /> Project page
            </button>
          </div>
          <p className="mt-2 text-[11px] leading-5 text-slate-400 dark:text-slate-500">
            “Check for updates” opens the GitHub releases page in your browser. There is no silent
            updater in v0.1.
          </p>
        </section>

        <section className="card p-5 lg:col-span-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <Terminal className="h-4 w-4 text-slate-400" /> Reset interface preferences
          </h2>
          <p className="mt-1 text-[12px] leading-5 text-slate-500 dark:text-slate-400">
            Restores the theme to “System” and verification to on. No files on disk are touched.
          </p>
          <button type="button" className="btn-secondary mt-3" onClick={resetPreferences}>
            <RotateCcw className="h-4 w-4" /> Reset preferences
          </button>
        </section>
      </div>

      <Notice tone="warning" className="mt-5" title="No hidden formatting">
        <span className="flex items-start gap-2">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Settings cannot change the write strategy or add filesystem formatting. Raw image writing
          is the only implemented strategy in this version.
        </span>
      </Notice>
    </div>
  );
}
