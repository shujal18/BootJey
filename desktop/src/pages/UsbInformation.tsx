import {
  Copy,
  HardDrive,
  Info,
  RefreshCw,
  Search,
  ShieldOff,
  Usb,
} from "lucide-react";
import { useMemo, useState } from "react";
import { BackendUnavailablePanel } from "../components/BackendBanner";
import { EmptyState } from "../components/EmptyState";
import { Notice } from "../components/Notice";
import { PageHeader } from "../components/PageHeader";
import { StatusPill } from "../components/StatusPill";
import type { PageId } from "../components/Sidebar";
import { cn, formatBytes } from "../lib/format";
import { useDesktop } from "../state/DesktopContext";

export function UsbInformation({ onNavigate }: { onNavigate: (page: PageId) => void }) {
  const {
    backendAvailable,
    devices,
    devicesLoading,
    devicesError,
    refreshDevices,
    selectedDevice,
    selectDevice,
  } = useDesktop();
  const [filter, setFilter] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visible = useMemo(() => {
    const query = filter.trim().toLowerCase();
    if (!query) return devices;
    return devices.filter((device) =>
      [device.displayName, device.id, device.vendor, device.model, device.serial, device.bus]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
  }, [devices, filter]);

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(value);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="USB Information"
        description="Read-only details about the removable devices the backend can see. This page cannot format, partition, or write."
        actions={
          <button
            type="button"
            className="btn-secondary"
            onClick={() => void refreshDevices()}
            disabled={!backendAvailable || devicesLoading}
          >
            <RefreshCw className={cn("h-4 w-4", devicesLoading && "animate-spin")} />
            Scan
          </button>
        }
      />

      {!backendAvailable && <BackendUnavailablePanel />}

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder="Filter by name, identifier, serial, or bus"
            className="input pl-9"
            aria-label="Filter devices"
          />
        </div>
        <StatusPill tone={devices.length ? "brand" : "neutral"}>
          {visible.length} of {devices.length} shown
        </StatusPill>
      </div>

      {devicesError && (
        <Notice tone="danger" className="mt-4">
          {devicesError}
        </Notice>
      )}

      {devices.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            icon={Usb}
            title={backendAvailable ? "No removable devices detected" : "Backend not connected"}
            description={
              backendAvailable
                ? "Connect a USB drive or SD card and scan again. If a drive is connected but missing, check the Logs page and the troubleshooting documentation."
                : "This page reads live data from the Rust backend. It does not contain sample devices."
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
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {visible.map((device) => (
            <article key={device.id} className="card overflow-hidden">
              <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center dark:border-white/10">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
                  {device.bus === "usb" ? <Usb className="h-5 w-5" /> : <HardDrive className="h-5 w-5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {device.displayName}
                    </h2>
                    {selectedDevice?.id === device.id && (
                      <StatusPill tone="brand">Selected for writing</StatusPill>
                    )}
                    {device.isSystem && <StatusPill tone="danger">System disk</StatusPill>}
                    {!device.removable && <StatusPill tone="warning">Not removable</StatusPill>}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void copy(device.id)}
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-300"
                      title="Copy device identifier"
                    >
                      {device.id}
                      {copiedId === device.id ? (
                        <span className="text-[9px] font-sans font-semibold uppercase text-emerald-500">
                          copied
                        </span>
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    className="btn-secondary h-8 px-3 text-[11px]"
                    onClick={() => {
                      selectDevice(device.id);
                      onNavigate("creator");
                    }}
                    disabled={device.isSystem || !device.removable}
                  >
                    Use in creator
                  </button>
                </div>
              </div>

              <dl className="grid gap-x-6 gap-y-3 p-4 text-[12px] sm:grid-cols-2 lg:grid-cols-3">
                <Fact label="Capacity" value={formatBytes(device.sizeBytes)} mono />
                <Fact label="Bus" value={device.connection || device.bus} />
                <Fact label="Partition table" value={device.partitionScheme?.toUpperCase() ?? "None detected"} />
                <Fact label="Filesystems" value={device.filesystems.length ? device.filesystems.join(", ") : "None mounted"} />
                <Fact
                  label="Mount points"
                  value={device.mountpoints.length ? device.mountpoints.join(", ") : "Not mounted"}
                  mono
                />
                <Fact label="Serial" value={device.serial || "Not reported"} mono />
                <Fact label="Vendor" value={device.vendor || "Not reported"} />
                <Fact label="Model" value={device.model || "Not reported"} />
                <Fact label="Raw path" value={device.path} mono />
                <div className="sm:col-span-2 lg:col-span-3">
                  <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Identity token
                  </dt>
                  <dd className="mt-0.5 break-all font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {device.identity}
                  </dd>
                  <p className="mt-1 text-[10px] leading-4 text-slate-400 dark:text-slate-500">
                    The writer re-enumerates and compares this token plus capacity before opening
                    the device, so swapping drives cannot redirect a write.
                  </p>
                </div>
              </dl>
            </article>
          ))}

          {visible.length === 0 && (
            <Notice tone="info">
              No devices match “{filter}”. Clear the filter to see all {devices.length} detected
              device{devices.length === 1 ? "" : "s"}.
            </Notice>
          )}
        </div>
      )}

      <section className="mt-5 grid gap-4 lg:grid-cols-2">
        <Notice tone="info" title="This page is read-only">
          Formatting, creating partitions, and changing filesystems are not implemented in v0.1.
          Writing an image replaces the drive's layout with the image's own layout.
        </Notice>
        <div className="card flex items-start gap-3 p-4">
          <ShieldOff className="mt-0.5 h-4.5 w-4.5 shrink-0 text-slate-400" />
          <div className="text-[11px] leading-5 text-slate-500 dark:text-slate-400">
            <p className="font-semibold text-slate-700 dark:text-slate-200">Why isn't my drive listed?</p>
            <p className="mt-1">
              The backend only offers devices the OS marks as USB or removable, and never the disk
              that backs the running system. Internal SATA/NVMe disks, virtual disks, and the boot
              volume are intentionally hidden.
            </p>
          </div>
        </div>
      </section>

      <button
        type="button"
        onClick={() => onNavigate("logs")}
        className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-brand-600 hover:underline dark:text-brand-300"
      >
        <Info className="h-3.5 w-3.5" /> Check the logs if detection fails
      </button>
    </div>
  );
}

function Fact({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
        {label}
      </dt>
      <dd
        className={cn(
          "mt-0.5 break-words text-slate-700 dark:text-slate-200",
          mono && "font-mono text-[11px]",
        )}
      >
        {value}
      </dd>
    </div>
  );
}
