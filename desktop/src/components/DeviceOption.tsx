import { AlertTriangle, Check, HardDrive, ShieldAlert, Usb } from "lucide-react";
import { cn, formatBytes } from "../lib/format";
import type { DeviceInfo } from "../lib/types";
import { StatusPill } from "./StatusPill";

export function DeviceOption({
  device,
  selected,
  onSelect,
}: {
  device: DeviceInfo;
  selected: boolean;
  onSelect: () => void;
}) {
  const Icon = device.bus === "usb" ? Usb : HardDrive;
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        "group w-full rounded-xl border p-4 text-left transition",
        selected
          ? "border-brand-500 bg-brand-50/70 ring-1 ring-brand-500/40 dark:bg-brand-500/[0.08]"
          : "border-slate-200 bg-white hover:border-brand-300 dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-brand-500/40",
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
            selected
              ? "bg-brand-600 text-white"
              : "bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400",
          )}
        >
          <Icon className="h-4.5 w-4.5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
              {device.displayName}
            </p>
            {device.isSystem && (
              <StatusPill tone="danger" dot>
                System disk
              </StatusPill>
            )}
            {!device.removable && <StatusPill tone="warning">Not removable</StatusPill>}
          </div>
          <p className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
            {device.id}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <StatusPill tone="brand">{formatBytes(device.sizeBytes)}</StatusPill>
            <StatusPill>{device.connection || device.bus}</StatusPill>
            {device.partitionScheme && (
              <StatusPill>{device.partitionScheme.toUpperCase()}</StatusPill>
            )}
            {device.filesystems.map((filesystem) => (
              <StatusPill key={filesystem}>{filesystem}</StatusPill>
            ))}
          </div>
          {device.mountpoints.length > 0 && (
            <p className="mt-2 truncate text-[11px] text-slate-500 dark:text-slate-400">
              Mounted at {device.mountpoints.join(", ")} — will be unmounted before writing.
            </p>
          )}
          {device.serial && (
            <p className="mt-1 truncate text-[11px] text-slate-400 dark:text-slate-500">
              Serial {device.serial}
            </p>
          )}
        </div>
        <span
          className={cn(
            "mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition",
            selected
              ? "border-brand-600 bg-brand-600 text-white"
              : "border-slate-300 group-hover:border-brand-400 dark:border-white/20",
          )}
        >
          {selected && <Check className="h-3 w-3" strokeWidth={3} />}
        </span>
      </div>
    </button>
  );
}

export function DeviceSafetyNote() {
  return (
    <div className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[12px] leading-5 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <p>
        Only removable media reported by the operating system is listed. Internal and system disks
        are filtered out by the backend and cannot be selected here.
      </p>
    </div>
  );
}

export function SystemDiskGuard() {
  return (
    <div className="flex items-center gap-2 text-[11px] text-slate-400 dark:text-slate-500">
      <ShieldAlert className="h-3.5 w-3.5" />
      System and internal disks are never offered as targets.
    </div>
  );
}
