import {
  ArrowRight,
  FileCheck2,
  HardDrive,
  RefreshCw,
  ScrollText,
  ShieldCheck,
  TriangleAlert,
  Usb,
} from "lucide-react";
import { BackendUnavailablePanel } from "../components/BackendBanner";
import { EmptyState } from "../components/EmptyState";
import { Notice } from "../components/Notice";
import { PageHeader } from "../components/PageHeader";
import { StatusPill } from "../components/StatusPill";
import { cn, formatBytes, shortPath } from "../lib/format";
import type { PageId } from "../components/Sidebar";
import { useDesktop } from "../state/DesktopContext";

export function Dashboard({ onNavigate }: { onNavigate: (page: PageId) => void }) {
  const {
    backendAvailable,
    appInfo,
    devices,
    devicesLoading,
    devicesError,
    refreshDevices,
    selectDevice,
    selectedDevice,
  } = useDesktop();

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="A local, safety-first tool for writing ISO and raw images to removable media. No accounts, no telemetry, no uploads."
      />

      {!backendAvailable && <BackendUnavailablePanel />}

      <section className="relative mt-5 overflow-hidden rounded-2xl bg-gradient-to-br from-ink-900 via-ink-900 to-brand-900 p-6 text-white shadow-panel sm:p-8">
        <div
          className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-brand-500/25 blur-3xl"
          aria-hidden
        />
        <div className="relative max-w-2xl">
          <StatusPill tone="brand" className="border-white/15 bg-white/10 text-brand-100">
            One Tool. Every OS. Every USB.
          </StatusPill>
          <h2 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Create bootable USB drives easily
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
            Windows, Linux, and raw/hybrid images. The app validates the image, rechecks the drive
            immediately before writing, and verifies the result when you ask it to.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-primary"
              onClick={() => onNavigate("creator")}
              disabled={!backendAvailable}
            >
              <Usb className="h-4 w-4" /> Start a write
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="btn border border-white/15 bg-white/5 text-white hover:bg-white/10"
              onClick={() => onNavigate("devices")}
            >
              <HardDrive className="h-4 w-4" /> Inspect devices
            </button>
          </div>
        </div>
      </section>

      <section className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatusCard
          icon={ShieldCheck}
          label="Backend"
          value={appInfo ? `bootjey-core ${appInfo.coreVersion}` : backendAvailable ? "Connecting…" : "Unavailable"}
          tone={appInfo ? "success" : backendAvailable ? "neutral" : "warning"}
          hint={appInfo ? appInfo.platform : "Tauri shell required"}
        />
        <StatusCard
          icon={TriangleAlert}
          label="Privileges"
          value={appInfo ? (appInfo.elevated ? "Elevated" : "Not elevated") : "Unknown"}
          tone={appInfo?.elevated ? "success" : "warning"}
          hint={appInfo?.elevated ? "Raw device access permitted" : "Writes will be denied"}
        />
        <StatusCard
          icon={Usb}
          label="Removable devices"
          value={devicesLoading ? "Scanning…" : String(devices.length)}
          tone={devices.length > 0 ? "brand" : "neutral"}
          hint="Internal/system disks excluded"
        />
        <StatusCard
          icon={FileCheck2}
          label="Write mode"
          value="Raw image"
          tone="brand"
          hint="MBR/GPT validated, SHA-256 optional"
        />
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Detected removable media
            </h2>
            <button
              type="button"
              onClick={() => void refreshDevices()}
              disabled={!backendAvailable || devicesLoading}
              className="btn-ghost h-8 px-2 text-[12px]"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", devicesLoading && "animate-spin")} />
              Refresh
            </button>
          </div>

          {devicesError && (
            <Notice tone="danger" className="mb-3">
              {devicesError}
            </Notice>
          )}

          {devices.length === 0 ? (
            <EmptyState
              icon={HardDrive}
              title={backendAvailable ? "Nothing connected" : "Preview mode"}
              description={
                backendAvailable
                  ? "Plug in a USB flash drive or SD card. Detection reads the operating system's storage list; it never invents a device."
                  : "Live device detection needs the Tauri backend. Start the app with npm run tauri dev."
              }
              action={
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => void refreshDevices()}
                  disabled={!backendAvailable || devicesLoading}
                >
                  <RefreshCw className={cn("h-4 w-4", devicesLoading && "animate-spin")} />
                  Scan now
                </button>
              }
            />
          ) : (
            <ul className="space-y-2">
              {devices.map((device) => (
                <li key={device.id}>
                  <button
                    type="button"
                    onClick={() => {
                      selectDevice(device.id);
                      onNavigate("creator");
                    }}
                    className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3 text-left transition hover:border-brand-300 hover:bg-brand-50/40 dark:border-white/10 dark:hover:border-brand-500/40 dark:hover:bg-brand-500/[0.06]"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400">
                      <Usb className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold text-slate-800 dark:text-slate-100">
                        {device.displayName}
                      </span>
                      <span className="block truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {device.id} · {formatBytes(device.sizeBytes)}
                        {device.mountpoints.length ? ` · ${device.mountpoints.join(", ")}` : ""}
                      </span>
                    </span>
                    {selectedDevice?.id === device.id && (
                      <StatusPill tone="brand">Selected</StatusPill>
                    )}
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-4">
          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <ShieldCheck className="h-4 w-4 text-emerald-500" /> Safety rules that are always on
            </h2>
            <ul className="mt-3 space-y-2.5 text-[12px] leading-5 text-slate-500 dark:text-slate-400">
              {[
                "Only removable media is offered; system disks never appear.",
                "The device must be re-validated immediately before opening it.",
                "You type the device identifier; a checkbox alone is not enough.",
                "A write is never reported successful unless it was flushed and, optionally, verified.",
              ].map((rule) => (
                <li key={rule} className="flex gap-2">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-emerald-500" />
                  {rule}
                </li>
              ))}
            </ul>
          </section>

          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <ScrollText className="h-4 w-4 text-slate-400" /> Local log
            </h2>
            <p className="mt-2 break-all font-mono text-[11px] leading-5 text-slate-500 dark:text-slate-400">
              {appInfo?.logPath ?? "Available once the backend starts."}
            </p>
            <button
              type="button"
              className="btn-secondary mt-3 w-full"
              onClick={() => onNavigate("logs")}
            >
              Open logs
            </button>
          </section>

          <Notice tone="warning" title="Version 0.1 scope">
            Raw/hybrid image writing only. File-copy mode, bootloader installation, formatting
            tools, and automatic updates are <strong>not implemented</strong>.
          </Notice>
        </div>
      </div>

      <p className="mt-5 text-[11px] text-slate-400 dark:text-slate-500">
        {appInfo?.dataDir ? `App data: ${shortPath(appInfo.dataDir, 90)}` : ""}
      </p>
    </div>
  );
}

function StatusCard({
  icon: Icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: typeof ShieldCheck;
  label: string;
  value: string;
  hint: string;
  tone: "neutral" | "success" | "warning" | "brand";
}) {
  const iconTone = {
    neutral: "bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400",
    success: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300",
    warning: "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300",
    brand: "bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300",
  }[tone];

  return (
    <div className="card flex items-start gap-3 p-4">
      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", iconTone)}>
        <Icon className="h-4.5 w-4.5" />
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          {label}
        </p>
        <p className="mt-0.5 truncate text-[13px] font-semibold text-slate-900 dark:text-white">
          {value}
        </p>
        <p className="mt-0.5 truncate text-[11px] text-slate-400 dark:text-slate-500">{hint}</p>
      </div>
    </div>
  );
}
