import { Menu, RefreshCw, ShieldCheck, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { cn } from "../lib/format";
import { useDesktop } from "../state/DesktopContext";
import { BackendBanner } from "./BackendBanner";
import { Sidebar, pages, type PageId } from "./Sidebar";
import { ThemeToggle } from "./ThemeToggle";

export function Shell({
  page,
  onNavigate,
  children,
}: {
  page: PageId;
  onNavigate: (page: PageId) => void;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { appInfo, devicesLoading, refreshDevices, backendAvailable } = useDesktop();
  const current = pages.find((item) => item.id === page);

  return (
    <div className="min-h-full bg-slate-100 dark:bg-ink-950">
      <Sidebar
        page={page}
        onNavigate={onNavigate}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="flex min-h-screen flex-col lg:pl-[236px]">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-white/[0.07] dark:bg-ink-950/85">
          <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="btn-ghost -ml-2 px-2 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Universal USB Boot Creator
              </p>
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {current?.title ?? "Dashboard"}
              </p>
            </div>

            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => void refreshDevices()}
                disabled={!backendAvailable || devicesLoading}
                className="btn-secondary h-8 px-2.5"
                title="Re-enumerate removable devices"
              >
                <RefreshCw className={cn("h-4 w-4", devicesLoading && "animate-spin")} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
              <ThemeToggle />
              {appInfo && (
                <span
                  className={cn(
                    "hidden items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold md:inline-flex",
                    appInfo.elevated
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                      : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
                  )}
                >
                  {appInfo.elevated ? (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  ) : (
                    <TriangleAlert className="h-3.5 w-3.5" />
                  )}
                  {appInfo.elevated ? "Elevated" : "Not elevated"}
                </span>
              )}
            </div>
          </div>
        </header>

        <BackendBanner />

        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-6">{children}</main>

        <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-5 pb-5 pt-2 text-[11px] text-slate-400 dark:text-slate-500">
          <span>Raw image mode · MBR &amp; GPT validation · SHA-256 verification</span>
          <span>v{appInfo?.version ?? "0.1.0"} · No analytics, no uploads</span>
        </footer>
      </div>
    </div>
  );
}
