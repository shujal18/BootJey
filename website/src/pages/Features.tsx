import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  FileWarning,
  Info,
  Layers,
  ShieldAlert,
  TriangleAlert,
  Usb,
} from "lucide-react";
import { Link } from "react-router-dom";
import { SectionHeading, Badge } from "../components/SectionHeading";
import { FeatureCard } from "../components/FeatureCard";
import { NavButton } from "../components/Button";
import { allFeatures } from "../lib/features";
import { officialDownloads } from "../lib/site";
import { usePageMeta } from "../lib/usePageMeta";

const imageSupport = [
  {
    name: "Windows 11",
    validation: "ISO 9660 + El Torito · large install.wim",
    layout: "UEFI (GPT) · Legacy (MBR) where the image supports it",
  },
  {
    name: "Windows 10",
    validation: "ISO 9660 + El Torito · install.esd/wim",
    layout: "UEFI (GPT) · Legacy (MBR) where the image supports it",
  },
  {
    name: "Ubuntu",
    validation: "Hybrid ISO · El Torito + isohybrid MBR",
    layout: "UEFI and Legacy BIOS",
  },
  {
    name: "Debian",
    validation: "Hybrid ISO · El Torito + isohybrid MBR",
    layout: "UEFI and Legacy BIOS",
  },
  {
    name: "Fedora",
    validation: "Hybrid ISO · El Torito",
    layout: "UEFI and Legacy BIOS",
  },
  {
    name: "Linux Mint",
    validation: "Hybrid ISO · El Torito",
    layout: "UEFI and Legacy BIOS",
  },
];

const errorHandling = [
  {
    error: "USB drive not detected",
    response: "Refresh enumeration, explain that the device may be unmounted or unsupported, and keep the Start button disabled.",
  },
  {
    error: "Insufficient capacity",
    response: "Compare the exact image and device sizes before any write begins and name the shortfall.",
  },
  {
    error: "Permission denied",
    response: "Ask the OS for elevation at launch and surface the platform-specific requirement instead of retrying silently.",
  },
  {
    error: "Device disconnected mid-write",
    response: "Abort the transfer, release the handle, and report how much was written. The drive is left in a known, incomplete state.",
  },
  {
    error: "Verification mismatch",
    response: "Fail the operation, keep the log, and recommend re-flashing rather than declaring success.",
  },
  {
    error: "Invalid or unsupported image",
    response: "Reject the file before touching the device when the ISO signature or boot record is missing.",
  },
];

export function Features() {
  usePageMeta(
    "Features",
    "MBR and GPT support, UEFI and Legacy boot, ISO validation, real USB detection, verification, and cross-platform desktop apps.",
  );

  return (
    <div>
      <section className="relative overflow-hidden border-b border-slate-200 dark:border-white/[0.06]">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-60" aria-hidden />
        <div className="container-page py-16 sm:py-20">
          <div className="max-w-3xl">
            <p className="eyebrow">
              <Layers className="h-3.5 w-3.5" /> Features
            </p>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl">
              Every control, <span className="gradient-text">explained</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 dark:text-slate-400">
              Boot media tools tend to hide the details until something fails. Here is what the app
              actually does, which formats it handles, and — just as importantly — what it will
              refuse to do.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Badge tone="blue">Rust writing engine</Badge>
              <Badge tone="green">Verification pass</Badge>
              <Badge tone="amber">No hidden defaults</Badge>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-16">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {allFeatures.map((feature) => (
            <FeatureCard key={feature.title} {...feature} />
          ))}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white py-16 dark:border-white/[0.06] dark:bg-white/[0.02]">
        <div className="container-page">
          <SectionHeading
            align="left"
            eyebrow="Boot firmware"
            title="MBR, GPT, UEFI, and Legacy — without the folklore"
            description="Partition scheme and firmware mode are related but not the same choice. The app inspects the image, explains the combination, and recommends one instead of quietly guessing."
          />

          <div className="mt-10 grid gap-4 lg:grid-cols-2">
            <div className="card p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300">
                  <Layers className="h-5 w-5" />
                </span>
                <h3 className="text-lg font-semibold">MBR partition scheme</h3>
              </div>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                {[
                  "Fits older BIOS firmware and some CSM configurations",
                  "Classic four-primary-partition limit and 2 TiB addressing limit",
                  "Useful when the target machine genuinely cannot boot GPT",
                  "Not automatically correct just because the PC is old",
                ].map((item) => (
                  <li key={item} className="flex gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" /> {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="card p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
                  <Layers className="h-5 w-5" />
                </span>
                <h3 className="text-lg font-semibold">GPT partition scheme</h3>
              </div>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                {[
                  "Expected by modern UEFI firmware",
                  "Redundant headers and CRC protection against corruption",
                  "Scales to large drives and many partitions",
                  "Traditional BIOS machines generally cannot boot it directly",
                ].map((item) => (
                  <li key={item} className="flex gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" /> {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 p-5 dark:border-white/10">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Cpu className="h-4 w-4 text-brand-500" /> UEFI boot mode
              </div>
              <p className="mt-2 text-[13px] leading-6 text-slate-600 dark:text-slate-400">
                Reads the EFI System Partition or the image's El Torito EFI boot image. Standard on
                machines manufactured in the last decade.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 p-5 dark:border-white/10">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Usb className="h-4 w-4 text-brand-500" /> Legacy BIOS boot mode
              </div>
              <p className="mt-2 text-[13px] leading-6 text-slate-600 dark:text-slate-400">
                Uses the image's MBR boot code and BIOS boot catalog. Needed for older hardware or
                firmware with Compatibility Support Module enabled.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-16">
        <SectionHeading
          align="left"
          eyebrow="Image support"
          title="What gets validated"
          description="The probe reads the ISO's own structures. It does not trust the file extension alone."
        />

        <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead className="bg-slate-100 text-[11px] uppercase tracking-wider text-slate-500 dark:bg-white/5 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Image family</th>
                  <th className="px-4 py-3 font-semibold">Detection</th>
                  <th className="px-4 py-3 font-semibold">Typical boot layout</th>
                  <th className="px-4 py-3 font-semibold">Official source</th>
                </tr>
              </thead>
              <tbody>
                {imageSupport.map((image) => {
                  const source = officialDownloads.find((item) =>
                    item.name.toLowerCase().includes(image.name.toLowerCase()) ||
                    image.name.toLowerCase().includes(item.name.toLowerCase()),
                  );
                  return (
                    <tr
                      key={image.name}
                      className="border-t border-slate-100 dark:border-white/[0.06]"
                    >
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                        {image.name}
                      </td>
                      <td className="px-4 py-3 text-[13px] text-slate-600 dark:text-slate-400">
                        {image.validation}
                      </td>
                      <td className="px-4 py-3 text-[13px] text-slate-600 dark:text-slate-400">
                        {image.layout}
                      </td>
                      <td className="px-4 py-3">
                        {source ? (
                          <a
                            href={source.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand-600 hover:underline dark:text-brand-300"
                          >
                            Official page <ArrowRight className="h-3 w-3" />
                          </a>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-slate-500 dark:text-slate-500">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          This table describes known image families, not a guarantee for every build. The app
          reports what it actually detects in the file you select and blocks combinations it cannot
          support.
        </p>
      </section>

      <section className="border-y border-slate-200 bg-white py-16 dark:border-white/[0.06] dark:bg-white/[0.02]">
        <div className="container-page grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <SectionHeading
              align="left"
              eyebrow="Failure modes"
              title="Errors you can act on"
              description="Every failure is reported with the stage, the device, and the recommended next step. The log is local and exportable."
            />
            <div className="mt-6 flex items-center gap-3 rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-800 dark:border-brand-500/20 dark:bg-brand-500/10 dark:text-brand-200">
              <ShieldAlert className="h-5 w-5 shrink-0" />
              The app never reports success after a failed or unverified write.
            </div>
          </div>
          <div className="space-y-3">
            {errorHandling.map((item) => (
              <div key={item.error} className="card p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <TriangleAlert className="h-4 w-4 text-amber-500" /> {item.error}
                </p>
                <p className="mt-1.5 text-[13px] leading-6 text-slate-600 dark:text-slate-400">
                  {item.response}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-16">
        <div className="card border-amber-200 bg-amber-50/60 p-6 sm:p-8 dark:border-amber-500/20 dark:bg-amber-400/[0.05]">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300">
              <FileWarning className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-amber-950 dark:text-amber-100">
                Deliberate limitations
              </h2>
              <ul className="mt-3 grid gap-2 text-sm leading-6 text-amber-900 dark:text-amber-200/90 sm:grid-cols-2">
                <li>
                  • A web page cannot format a drive. The site only distributes the desktop app.
                </li>
                <li>• Operating system images are never bundled; licensing stays with you.</li>
                <li>• Not every ISO supports both MBR and GPT; the app warns instead of guessing.</li>
                <li>
                  • Version {`0.1.x`} writes raw hybrid images. File-copy/bootloader-authoring mode
                  is tracked as future work, not pretended to exist.
                </li>
              </ul>
              <NavButton to="/docs" variant="outline" size="sm" className="mt-5 bg-white/60 dark:bg-transparent">
                Read the implementation notes <ArrowRight className="h-3.5 w-3.5" />
              </NavButton>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page pb-20">
        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row dark:border-white/10 dark:bg-white/[0.03]">
          <div>
            <h2 className="text-lg font-semibold">Ready to build a drive?</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Grab the build for your platform or read the usage guide first.
            </p>
          </div>
          <div className="flex gap-2">
            <NavButton to="/downloads" size="md">
              Downloads <ArrowRight className="h-4 w-4" />
            </NavButton>
            <Link
              to="/docs/usage"
              className="inline-flex h-11 items-center rounded-xl px-4 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5"
            >
              Usage guide
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
