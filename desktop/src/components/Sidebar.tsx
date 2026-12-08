import {
  HardDrive,
  Info,
  LayoutDashboard,
  ScrollText,
  Settings,
  ShieldCheck,
  Usb,
  X,
} from "lucide-react";
import { cn } from "../lib/format";
import { useDesktop } from "../state/DesktopContext";
import { Logo } from "./Logo";
import { StatusPill } from "./StatusPill";

export type PageId =
  | "dashboard"
  | "creator"
  | "devices"
  | "settings"
  | "logs"
  | "about";

export const pages: Array<{
  id: PageId;
  label: string;
  title: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: "dashboard", label: "Dashboard", title: "Dashboard", icon: LayoutDashboard },
  { id: "creator", label: "USB Creator", title: "USB Creator", icon: Usb },
  { id: "devices", label: "USB Information", title: "USB Information", icon: HardDrive },
  { id: "settings", label: "Settings", title: "Settings", icon: Settings },
  { id: "logs", label: "Logs", title: "Logs", icon: ScrollText },
  { id: "about", label: "About", title: "About", icon: Info },
];

export function Sidebar({
  page,
  onNavigate,
  mobileOpen,
  onCloseMobile,
}: {
  page: PageId;
  onNavigate: (page: PageId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const { appInfo, backendAvailable } = useDesktop();

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-sm lg:hidden"
        />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[236px] flex-col bg-ink-900 text-white transition-transform duration-200 lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 items-center justify-between px-4">
          <Logo />
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3">
          {pages.map((item) => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  onCloseMobile();
                }}
                aria-current={active ? "page" : undefined}
                className={cn("sidebar-link w-full text-left", active && "sidebar-link-active")}
              >
                <Icon className={cn("h-4.5 w-4.5", active ? "text-brand-300" : "")} />
                {item.label}
                {item.id === "creator" && (
                  <span className="ml-auto rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wide text-slate-300">
                    write
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-white/[0.07] p-4">
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <ShieldCheck
              className={cn("h-3.5 w-3.5", appInfo?.elevated ? "text-emerald-400" : "text-amber-400")}
            />
            {appInfo
              ? appInfo.elevated
                ? "Running elevated"
                : "Not elevated — writes will fail"
              : backendAvailable
                ? "Checking privileges…"
                : "Backend not connected"}
          </div>
          <div className="flex items-center justify-between gap-2">
            <StatusPill tone={backendAvailable ? "success" : "warning"} dot>
              {backendAvailable ? "Backend online" : "Preview only"}
            </StatusPill>
            <span className="font-mono text-[10px] text-slate-500">
              v{appInfo?.version ?? "0.1.0"}
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
