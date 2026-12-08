import { FileImage, RefreshCw, X } from "lucide-react";
import { formatBytes, shortPath } from "../lib/format";
import { bootModeLabel, schemeLabel } from "../lib/image";
import type { ImageInfo } from "../lib/types";
import { Notice } from "./Notice";
import { StatusPill } from "./StatusPill";

export function ImageSummary({
  image,
  busy,
  onChange,
  onClear,
}: {
  image: ImageInfo;
  busy: boolean;
  onChange: () => void;
  onClear: () => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-white/[0.03]">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
          <FileImage className="h-4.5 w-4.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
            {image.fileName}
          </p>
          <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
            {shortPath(image.path, 64)}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <StatusPill tone="brand">{formatBytes(image.sizeBytes)}</StatusPill>
            <StatusPill>{image.format.toUpperCase()}</StatusPill>
            <StatusPill>{schemeLabel(image.partitionScheme)}</StatusPill>
            <StatusPill>{bootModeLabel(image)}</StatusPill>
            {image.family !== "Unknown" && <StatusPill>{image.family}</StatusPill>}
          </div>
          {image.volumeLabel && (
            <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
              Volume label: <span className="font-mono">{image.volumeLabel}</span>
            </p>
          )}
        </div>
        <div className="flex shrink-0 gap-1">
          <button
            type="button"
            className="btn-ghost h-8 px-2"
            onClick={onChange}
            disabled={busy}
            title="Choose another image"
          >
            <RefreshCw className="h-4 w-4" />
            <span className="sr-only">Choose another image</span>
          </button>
          <button
            type="button"
            className="btn-ghost h-8 px-2"
            onClick={onClear}
            disabled={busy}
            title="Remove image"
          >
            <X className="h-4 w-4" />
            <span className="sr-only">Remove image</span>
          </button>
        </div>
      </div>

      <div className="mt-3 grid gap-1.5 border-t border-slate-200 pt-3 text-[11px] text-slate-500 sm:grid-cols-2 dark:border-white/10 dark:text-slate-400">
        <span>ISO 9660: {image.isIso9660 ? "yes" : "no"}</span>
        <span>El Torito: {image.hasElTorito ? "yes" : "no"}</span>
        <span>UEFI boot entry: {image.supportsUefi ? "yes" : "no"}</span>
        <span>Legacy BIOS entry: {image.supportsLegacy ? "yes" : "no"}</span>
      </div>

      {image.warnings.length > 0 && (
        <div className="mt-3 space-y-2">
          {image.warnings.map((warning) => (
            <Notice key={warning} tone="warning">
              {warning}
            </Notice>
          ))}
        </div>
      )}
    </div>
  );
}
