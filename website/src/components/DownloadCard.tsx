import { ArrowUpRight, Download, FileText, Package } from "lucide-react";
import { archLabels, platformLabels } from "../lib/platform";
import type { PlatformId } from "../lib/releases";
import type { ClassifiedAsset } from "../lib/releases";
import { formatBytes } from "../lib/format";
import { PlatformIcon } from "./PlatformIcon";
import { Badge } from "./SectionHeading";

const requirements: Record<PlatformId, string[]> = {
  windows: [
    "Windows 10 or Windows 11 (64-bit)",
    "Accept the UAC prompt when the app launches",
    "USB flash drive of at least the image size",
  ],
  macos: [
    "macOS 11 Big Sur or newer",
    "Intel or Apple Silicon",
    "Approve the administrator prompt at launch",
  ],
  linux: [
    "Ubuntu, Debian, Fedora, or compatible distribution",
    "DEB for Debian/Ubuntu, RPM for Fedora/RHEL",
    "AppImage builds need chmod +x before running",
    "PolicyKit/udisks2 for safe unmounting",
  ],
};

const compactArch: Record<string, string> = {
  x64: "x64",
  arm64: "arm64",
  universal: "Universal",
  unknown: "",
};

/** Short package-format label, e.g. "DEB", "AppImage", "DMG". */
function formatName(asset: ClassifiedAsset): string {
  const extension = asset.filename.split(".").pop()?.toLowerCase() ?? "";
  return extension === "appimage" ? "AppImage" : extension.toUpperCase();
}

/** Distinguishes alternatives that share an architecture, e.g. "x64 RPM". */
function alternativeLabel(asset: ClassifiedAsset): string {
  const arch = compactArch[asset.arch] ?? archLabels[asset.arch];
  return [arch, formatName(asset)].filter(Boolean).join(" ") || asset.filename;
}

export function DownloadCard({
  platform,
  asset,
  version,
  releaseUrl,
  isDetected = false,
  alternatives = [],
}: {
  platform: PlatformId;
  asset: ClassifiedAsset | null;
  version: string | null;
  releaseUrl: string;
  isDetected?: boolean;
  alternatives?: ClassifiedAsset[];
}) {
  const name = platformLabels[platform];

  return (
    <div
      className={`card relative flex flex-col p-6 ${
        isDetected ? "border-brand-300 dark:border-brand-500/40" : ""
      }`}
    >
      {isDetected && (
        <span className="absolute -top-3 left-6">
          <Badge tone="blue">Your platform</Badge>
        </span>
      )}

      <div className="flex items-center justify-between">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200">
          <PlatformIcon platform={platform} className="h-6 w-6" />
        </span>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          {version ?? "No public build"}
        </span>
      </div>

      <h3 className="mt-4 text-lg font-semibold">{name}</h3>
      <p className="mt-1 text-[13px] text-slate-500 dark:text-slate-400">
        {asset
          ? `${compactArch[asset.arch] || archLabels[asset.arch]} · ${formatName(asset)}`
          : "No installer published in the latest release"}
      </p>

      {asset ? (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Package className="h-3.5 w-3.5" /> {asset.filename}
            </span>
            {asset.size > 0 && (
              <>
                <span aria-hidden>·</span>
                <span>{formatBytes(asset.size)}</span>
              </>
            )}
          </div>

          <a
            href={asset.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white shadow-[0_10px_30px_-12px_rgba(37,99,235,0.9)] transition hover:bg-brand-500"
          >
            <Download className="h-4 w-4" />
            Download for {name}
          </a>
        </>
      ) : (
        <button
          type="button"
          disabled
          className="mt-5 inline-flex h-11 cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 px-5 text-sm font-semibold text-slate-400 dark:border-white/15 dark:text-slate-500"
        >
          <Download className="h-4 w-4" />
          Not published yet
        </button>
      )}

      <div className="mt-5 border-t border-slate-100 pt-4 dark:border-white/[0.07]">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Minimum requirements
        </p>
        <ul className="mt-2 space-y-1.5">
          {requirements[platform].map((requirement) => (
            <li
              key={requirement}
              className="flex gap-2 text-[12px] leading-5 text-slate-600 dark:text-slate-400"
            >
              <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-brand-500" />
              {requirement}
            </li>
          ))}
        </ul>
      </div>

      {alternatives.length > 0 && (
        <div className="mt-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Other builds
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {alternatives.map((alternative) => (
              <a
                key={alternative.filename}
                href={alternative.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-[10px] text-slate-600 transition hover:border-brand-300 hover:text-brand-600 dark:border-white/10 dark:text-slate-400 dark:hover:border-brand-500/40 dark:hover:text-brand-300"
                title={`${alternative.filename} (${formatBytes(alternative.size)})`}
              >
                {alternativeLabel(alternative)}
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="mt-auto flex items-center gap-4 pt-5">
        <a
          href={releaseUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300"
        >
          <FileText className="h-3.5 w-3.5" /> Release notes
        </a>
        <a
          href={`${releaseUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
        >
          All assets <ArrowUpRight className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}
