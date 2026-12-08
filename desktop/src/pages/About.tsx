import {
  BookOpen,
  ExternalLink,
  Github,
  Heart,
  MonitorSmartphone,
  ShieldCheck,
  Usb,
  XCircle,
} from "lucide-react";
import { Logo } from "../components/Logo";
import { Notice } from "../components/Notice";
import { PageHeader } from "../components/PageHeader";
import { StatusPill } from "../components/StatusPill";
import { links } from "../lib/links";
import * as api from "../lib/tauri";
import { useDesktop } from "../state/DesktopContext";

const platforms = [
  { name: "Windows", detail: "Windows 10 / 11 x64 · EXE & MSI" },
  { name: "macOS", detail: "Intel & Apple Silicon · DMG & PKG" },
  { name: "Linux", detail: "Ubuntu / Debian / Fedora · AppImage, DEB, RPM" },
];

export function About() {
  const { appInfo, backendAvailable } = useDesktop();

  const open = (url: string) => {
    void api.openExternal(url).catch(() => {
      // Links are non-critical; the URL is also printed in the footer.
    });
  };

  return (
    <div>
      <PageHeader
        title="About"
        description="Universal USB Boot Creator is a local desktop tool for turning ISO and raw images into bootable USB drives."
      />

      <section className="card overflow-hidden">
        <div className="relative overflow-hidden bg-gradient-to-br from-ink-900 via-ink-900 to-brand-900 p-6 text-white sm:p-8">
          <div
            className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-brand-500/25 blur-3xl"
            aria-hidden
          />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15">
              <Usb className="h-9 w-9 text-white" />
            </span>
            <div className="min-w-0">
              <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">
                Universal USB Boot Creator
              </h2>
              <p className="mt-1 text-sm font-semibold text-brand-200">
                One Tool. Every OS. Every USB.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <StatusPill tone="brand" className="border-white/15 bg-white/10 text-brand-100">
                  v{appInfo?.version ?? "0.1.0"}
                </StatusPill>
                <StatusPill className="border-white/15 bg-white/10 text-slate-200">
                  MIT license
                </StatusPill>
                <StatusPill className="border-white/15 bg-white/10 text-slate-200">
                  Rust + Tauri + React
                </StatusPill>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-5 p-6 sm:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">What it does</h3>
            <ul className="mt-2 space-y-2 text-[12px] leading-5 text-slate-500 dark:text-slate-400">
              <li>• Enumerates removable devices through the operating system.</li>
              <li>• Probes ISO 9660, El Torito, UEFI/legacy boot entries, and MBR/GPT signatures.</li>
              <li>• Writes raw/hybrid images byte-for-byte with progress and cancellation.</li>
              <li>• Flushes and optionally verifies the written region with SHA-256.</li>
              <li>• Keeps a local log; nothing is uploaded.</li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Environment</h3>
            <dl className="mt-2 space-y-2 text-[12px]">
              <Row label="Platform" value={appInfo?.platform ?? "Not connected"} />
              <Row label="Backend" value={appInfo?.backend ?? "bootjey-core"} />
              <Row label="Core version" value={appInfo?.coreVersion ?? "—"} mono />
              <Row
                label="Privileges"
                value={appInfo ? (appInfo.elevated ? "Elevated" : "Not elevated") : "Unknown"}
              />
            </dl>
          </div>
        </div>
      </section>

      <section className="mt-5 grid gap-4 sm:grid-cols-3">
        {platforms.map((platform) => (
          <div key={platform.name} className="card p-4">
            <div className="flex items-center gap-2">
              <MonitorSmartphone className="h-4 w-4 text-brand-500" />
              <p className="text-[13px] font-semibold text-slate-900 dark:text-white">
                {platform.name}
              </p>
            </div>
            <p className="mt-1 text-[11px] leading-5 text-slate-500 dark:text-slate-400">
              {platform.detail}
            </p>
          </div>
        ))}
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="card p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <XCircle className="h-4 w-4 text-amber-500" /> Limitations in v0.1
          </h3>
          <ul className="mt-2 space-y-2 text-[12px] leading-5 text-slate-500 dark:text-slate-400">
            <li>• File-copy mode and bootloader installation are not implemented.</li>
            <li>• The app cannot create or convert partition tables; the image decides the layout.</li>
            <li>• There is no integrated formatting or partitioning tool.</li>
            <li>• Builds are unsigned unless the release notes say otherwise.</li>
            <li>• No silent updater and no privileged helper process.</li>
          </ul>
        </section>

        <section className="card p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <ShieldCheck className="h-4 w-4 text-emerald-500" /> Safety and privacy
          </h3>
          <ul className="mt-2 space-y-2 text-[12px] leading-5 text-slate-500 dark:text-slate-400">
            <li>• No analytics, accounts, or telemetry.</li>
            <li>• ISO and USB contents are never transmitted.</li>
            <li>• System and internal disks are filtered before they reach the UI.</li>
            <li>• The typed device identifier and fresh re-enumeration are mandatory.</li>
            <li>• Partial writes are reported as failures, never as success.</li>
          </ul>
          <button
            type="button"
            className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-brand-600 hover:underline dark:text-brand-300"
            onClick={() => open(links.security)}
            disabled={!backendAvailable}
          >
            Read the security model <ExternalLink className="h-3.5 w-3.5" />
          </button>
        </section>
      </div>

      <section className="card mt-5 flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <Logo className="shrink-0" />
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <LinkButton label="GitHub" icon={Github} url={links.github} onOpen={open} />
          <LinkButton label="Documentation" icon={BookOpen} url={links.docs} onOpen={open} />
          <LinkButton label="Releases" icon={ExternalLink} url={links.releases} onOpen={open} />
          <LinkButton label="License" icon={Heart} url={links.license} onOpen={open} />
        </div>
      </section>

      <p className="mt-4 text-center text-[11px] text-slate-400 dark:text-slate-500">
        Built with Rust, Tauri, React, and Tailwind CSS. Apple and Linux logos from simple-icons
        (CC0). No affiliation with the operating-system vendors.
      </p>

      <Notice tone="info" className="mt-4">
        The project links point at the repository configured in{" "}
        <code className="font-mono">desktop/src/lib/links.ts</code>. If you fork the project, update
        that file and the website's <code className="font-mono">site.ts</code>.
      </Notice>
    </div>
  );
}

function Row({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-slate-400 dark:text-slate-500">{label}</dt>
      <dd
        className={
          mono
            ? "font-mono text-[11px] text-slate-700 dark:text-slate-200"
            : "text-slate-700 dark:text-slate-200"
        }
      >
        {value}
      </dd>
    </div>
  );
}

function LinkButton({
  label,
  icon: Icon,
  url,
  onOpen,
}: {
  label: string;
  icon: typeof Github;
  url: string;
  onOpen: (url: string) => void;
}) {
  return (
    <button type="button" className="btn-secondary h-9 px-3 text-[12px]" onClick={() => onOpen(url)}>
      <Icon className="h-3.5 w-3.5" /> {label}
    </button>
  );
}
