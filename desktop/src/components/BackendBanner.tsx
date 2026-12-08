import { Terminal, TriangleAlert } from "lucide-react";
import { useDesktop } from "../state/DesktopContext";

export function BackendBanner() {
  const { backendAvailable, appInfoError } = useDesktop();

  if (backendAvailable && !appInfoError) return null;

  return (
    <div className="border-b border-amber-200 bg-amber-50 px-5 py-2.5 text-amber-900 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-100">
      <div className="mx-auto flex max-w-6xl items-start gap-2.5 text-[12px] leading-5">
        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-500 dark:text-amber-300" />
        <p>
          {backendAvailable ? (
            <>
              The backend responded with an error, so live device data may be unavailable:{" "}
              <span className="font-mono">{appInfoError}</span>
            </>
          ) : (
            <>
              <strong>Backend unavailable.</strong> This is the web preview. Device detection,
              image probing, and writing only work inside the Tauri shell (
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono dark:bg-amber-500/15">
                npm run tauri dev
              </code>
              ). Nothing on this page is simulated.
            </>
          )}
        </p>
      </div>
    </div>
  );
}

export function BackendUnavailablePanel() {
  return (
    <div className="card flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400">
        <Terminal className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-900 dark:text-white">
          Run the desktop backend to continue
        </p>
        <p className="mt-1 text-[13px] leading-6 text-slate-500 dark:text-slate-400">
          Start the full application with{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[12px] dark:bg-white/10">
            cd desktop && npm run tauri dev
          </code>
          . The browser preview deliberately shows no drives and no progress bars.
        </p>
      </div>
    </div>
  );
}
