import {
  ArrowRight,
  CheckCircle2,
  Download,
  FileCheck2,
  Github,
  Lock,
  RefreshCw,
  ScanLine,
  ServerOff,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { AppPreview } from "../components/AppPreview";
import { Badge, SectionHeading } from "../components/SectionHeading";
import { ExternalButton, NavButton } from "../components/Button";
import { FeatureCard } from "../components/FeatureCard";
import { Faq } from "../components/Faq";
import { PlatformIcon } from "../components/PlatformIcon";
import { detectVisitorPlatform } from "../lib/platform";
import { officialDownloads, site } from "../lib/site";
import { homeFeatures } from "../lib/features";
import type { PlatformId } from "../lib/releases";
import { cn } from "../lib/format";

const safetyChecks = [
  {
    icon: ScanLine,
    title: "Target allowlist",
    text: "Only device paths that match a strict platform pattern can reach the writer.",
  },
  {
    icon: ShieldCheck,
    title: "Removable-only",
    text: "Internal and system disks are filtered out during enumeration, not just in the UI.",
  },
  {
    icon: RefreshCw,
    title: "Revalidated before writing",
    text: "Capacity, identity, and removability are read again after you confirm.",
  },
  {
    icon: Lock,
    title: "Typed confirmation",
    text: "Destructive writes require the exact device identifier — no muscle-memory OK button.",
  },
  {
    icon: ServerOff,
    title: "Nothing leaves your machine",
    text: "Images and drive contents are never uploaded. There are no accounts and no telemetry.",
  },
  {
    icon: FileCheck2,
    title: "Verification pass",
    text: "When enabled, the written region is read back and hashed before success is reported.",
  },
];

const steps = [
  {
    number: "01",
    title: "Pick your drive",
    text: "Plug in a USB drive. Review its model, capacity, identifier, and connection type before selecting it.",
  },
  {
    number: "02",
    title: "Choose an image",
    text: "Select an official ISO. The app validates it, detects the boot layout, and recommends MBR or GPT.",
  },
  {
    number: "03",
    title: "Write and verify",
    text: "Confirm the exact target, watch real progress, and optionally verify the written data.",
  },
];

const faqs = [
  {
    question: "Does the website write to my USB drive?",
    answer:
      "No. Browser pages cannot safely or reliably partition block devices. The website is the documentation and download portal; all detection and writing happens in the desktop application through its Rust backend.",
  },
  {
    question: "Why does the app need administrator or root access?",
    answer:
      "Raw block-device access requires elevated privileges. BootJey asks the operating system for them when it starts (UAC on Windows, administrator authorization on macOS, PolicyKit or sudo on Linux) and never reads your password itself. The full target validation still runs immediately before writing, and disk operations are never exposed to remote web content.",
  },
  {
    question: "Can every ISO use both MBR and GPT?",
    answer:
      "No. The image ships its own boot structure. Many hybrid Linux ISOs boot under both schemes, while Windows installers have their own requirements. The app shows the scheme detected in the image and warns when a manual choice is not supported instead of guessing.",
  },
  {
    question: "Do I need a separate tool to download the ISO?",
    answer:
      "No. Download the image from the official vendor link, then point the app at the file. Images are never bundled with the application for licensing reasons.",
  },
];

const platformOrder: PlatformId[] = ["windows", "macos", "linux"];

export function Home() {
  const visitor = detectVisitorPlatform();

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-70" aria-hidden />
        <div
          className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-brand-500/15 blur-[120px] dark:bg-brand-600/20"
          aria-hidden
        />
        <div className="container-page grid items-center gap-14 pb-16 pt-14 sm:pt-20 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pb-24 lg:pt-24">
          <div>
            <p className="eyebrow">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-500 opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand-500" />
              </span>
              Open source · Windows · macOS · Linux
            </p>

            <h1 className="mt-6 text-[2.6rem] font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
              Create <span className="gradient-text">Bootable USB</span> Drives Easily
            </h1>

            <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg dark:text-slate-400">
              One powerful tool for creating bootable USB drives for Windows, Linux, and other
              operating systems.
            </p>

            <div className="mt-8 flex flex-wrap gap-2.5">
              {platformOrder.map((platform) => {
                const label = platform === "macos" ? "macOS" : platform === "windows" ? "Windows" : "Linux";
                const detected = visitor === platform;
                return (
                  <NavButton
                    key={platform}
                    to="/downloads"
                    variant={detected ? "primary" : "outline"}
                    size="md"
                    className={cn(!detected && "bg-white/70 dark:bg-white/5")}
                  >
                    <PlatformIcon platform={platform} className="h-4 w-4" />
                    Download for {label}
                  </NavButton>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <ExternalButton
                href={site.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="ghost"
                size="sm"
                className="-ml-2"
              >
                <Github className="h-4 w-4" /> View GitHub
              </ExternalButton>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <Link
                to="/docs"
                className="inline-flex items-center gap-1 text-[13px] font-medium text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-300"
              >
                Read the docs <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-slate-200 pt-6 dark:border-white/10">
              {[
                { value: "3", label: "Desktop platforms" },
                { value: "2", label: "Partition schemes" },
                { value: "0", label: "Telemetry calls" },
              ].map((item) => (
                <div key={item.label}>
                  <dt className="text-2xl font-bold text-slate-900 dark:text-white">
                    {item.value}
                  </dt>
                  <dd className="mt-0.5 text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-500">
                    {item.label}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <AppPreview />
        </div>
      </section>

      {/* Image compatibility strip */}
      <section className="border-y border-slate-200 bg-white/60 py-8 dark:border-white/[0.06] dark:bg-white/[0.02]">
        <div className="container-page">
          <div className="flex flex-col items-center gap-5 sm:flex-row sm:justify-between">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">
              Built for official images
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-3">
              {officialDownloads.map((os) => (
                <a
                  key={os.name}
                  href={os.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={os.note}
                  className="text-sm font-semibold text-slate-500 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                >
                  {os.name}
                </a>
              ))}
              <span className="text-sm font-medium text-slate-400 dark:text-slate-600">+ more</span>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="container-page py-20 sm:py-24">
        <SectionHeading
          eyebrow="Capabilities"
          title="Serious tooling, plain-language interface"
          description="Everything needed to build a correct boot drive, with the sharp edges documented instead of hidden."
        />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {homeFeatures.map((feature) => (
            <FeatureCard key={feature.title} {...feature} />
          ))}
        </div>
        <div className="mt-8 text-center">
          <NavButton to="/features" variant="outline">
            Explore all features <ArrowRight className="h-4 w-4" />
          </NavButton>
        </div>
      </section>

      {/* Safety */}
      <section className="relative overflow-hidden border-y border-slate-200 bg-white py-20 dark:border-white/[0.06] dark:bg-[#0a0f1c] sm:py-24">
        <div className="pointer-events-none absolute right-0 top-1/2 h-[420px] w-[420px] -translate-y-1/2 rounded-full bg-emerald-500/10 blur-[100px]" aria-hidden />
        <div className="container-page grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <Badge tone="green">
              <ShieldCheck className="h-3 w-3" /> Safety by construction
            </Badge>
            <h2 className="mt-5 text-3xl font-bold sm:text-4xl">
              A format button should make you nervous. This app respects that.
            </h2>
            <p className="mt-4 max-w-lg text-[15px] leading-7 text-slate-600 dark:text-slate-400">
              Selecting the wrong disk destroys data. The safeguards are enforced in the Rust
              backend, not just drawn in the interface, and they cannot be switched off in
              Settings.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <NavButton to="/docs/security" variant="secondary" size="sm">
                Read the security model
              </NavButton>
              <ExternalButton
                href={`${site.githubUrl}/blob/main/docs/security.md`}
                target="_blank"
                rel="noopener noreferrer"
                variant="ghost"
                size="sm"
              >
                Audit the source <ArrowRight className="h-3.5 w-3.5" />
              </ExternalButton>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {safetyChecks.map((check) => (
              <div key={check.title} className="card p-4">
                <check.icon className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="mt-3 text-sm font-semibold">{check.title}</h3>
                <p className="mt-1 text-[12px] leading-5 text-slate-600 dark:text-slate-400">
                  {check.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="container-page py-20 sm:py-24">
        <SectionHeading
          eyebrow="How it works"
          title="Three deliberate steps"
          description="No hidden defaults and no one-click surprise. You confirm the target immediately before anything is written."
        />
        <div className="relative mt-14 grid gap-8 md:grid-cols-3">
          <div className="absolute left-0 right-0 top-6 hidden h-px bg-gradient-to-r from-transparent via-slate-300 to-transparent md:block dark:via-white/15" aria-hidden />
          {steps.map((step) => (
            <div key={step.number} className="relative">
              <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-white font-mono text-sm font-semibold text-brand-600 shadow-soft dark:border-white/15 dark:bg-ink-800 dark:text-brand-300">
                {step.number}
              </div>
              <h3 className="mt-5 text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 max-w-sm text-sm leading-6 text-slate-600 dark:text-slate-400">
                {step.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* MBR vs GPT */}
      <section className="border-y border-slate-200 bg-white py-20 dark:border-white/[0.06] dark:bg-white/[0.02] sm:py-24">
        <div className="container-page">
          <SectionHeading
            eyebrow="Partition schemes"
            title="MBR or GPT, explained before you choose"
            description="The right answer depends on the image and the firmware, not on a coin flip. The app detects what the ISO ships and explains the trade-off."
          />
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            <div className="card p-6">
              <div className="flex items-center justify-between">
                <h3 className="font-mono text-xl font-bold">MBR</h3>
                <Badge tone="amber">Legacy compatibility</Badge>
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
                Master Boot Record partitioning. Understood by older BIOS firmware and useful for
                legacy boot configurations. Classic MBR limits apply: four primary partitions and a
                2 TiB disk limit in the traditional form.
              </p>
              <ul className="mt-4 space-y-2">
                {[
                  "Legacy BIOS and CSM boot paths",
                  "Some older utility and recovery images",
                  "Limited partition count and disk size",
                ].map((item) => (
                  <li key={item} className="flex gap-2 text-[13px] text-slate-600 dark:text-slate-400">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" /> {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="card border-brand-200 p-6 ring-1 ring-brand-100 dark:border-brand-500/30 dark:ring-brand-500/10">
              <div className="flex items-center justify-between">
                <h3 className="font-mono text-xl font-bold">GPT</h3>
                <Badge tone="blue">Modern default</Badge>
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
                GUID Partition Table. The expected layout for modern UEFI firmware, with redundant
                headers and support for large disks and many partitions. Most current 64-bit systems
                boot this way.
              </p>
              <ul className="mt-4 space-y-2">
                {[
                  "Modern UEFI firmware",
                  "Most current Linux and Windows installers",
                  "Large drives and modern partition layouts",
                ].map((item) => (
                  <li key={item} className="flex gap-2 text-[13px] text-slate-600 dark:text-slate-400">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" /> {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="mx-auto mt-6 max-w-2xl text-center text-xs leading-5 text-slate-500 dark:text-slate-500">
            An ISO carries its own boot structure. Not every image supports both schemes, so the
            app reports the detected layout and warns instead of promising universal compatibility.
            <Link to="/docs/mbr-vs-gpt" className="ml-1 font-semibold text-brand-600 hover:underline dark:text-brand-300">
              Full comparison →
            </Link>
          </p>
        </div>
      </section>

      {/* Downloads */}
      <section className="container-page py-20 sm:py-24">
        <SectionHeading
          eyebrow="Downloads"
          title="Native on the desktop you already use"
          description="Installers are published as versioned GitHub Releases. Download links appear only after a release asset actually exists."
        />
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            { platform: "windows" as const, name: "Windows", builds: "EXE · MSI" },
            { platform: "macos" as const, name: "macOS", builds: "DMG · PKG · Intel & Apple Silicon" },
            { platform: "linux" as const, name: "Linux", builds: "AppImage · DEB · RPM" },
          ].map((item) => (
            <Link
              key={item.platform}
              to="/downloads"
              className="card card-hover group flex items-center gap-4 p-5"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-white/[0.06] dark:text-slate-200">
                <PlatformIcon platform={item.platform} className="h-6 w-6" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-900 dark:text-white">{item.name}</p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{item.builds}</p>
              </div>
              <Download className="h-4 w-4 text-slate-400 transition group-hover:text-brand-600 dark:group-hover:text-brand-300" />
            </Link>
          ))}
        </div>
        <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-500">
          Current source version {site.version} ·{" "}
          <a
            href={site.releasesUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-brand-600 hover:underline dark:text-brand-300"
          >
            Browse all releases
          </a>
        </p>
      </section>

      {/* FAQ */}
      <section className="border-t border-slate-200 bg-white py-20 dark:border-white/[0.06] dark:bg-[#0a0f1c] sm:py-24">
        <div className="container-page grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <SectionHeading
              align="left"
              eyebrow="Questions"
              title="Straight answers"
              description="The parts people usually ask about before trusting a disk utility."
            />
            <div className="mt-6 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <Github className="h-4 w-4" />
              <a
                href={site.issuesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-brand-600 hover:underline dark:text-brand-300"
              >
                Ask on GitHub
              </a>
            </div>
          </div>
          <div className="space-y-3">
            {faqs.map((faq) => (
              <Faq key={faq.question} question={faq.question}>
                {faq.answer}
              </Faq>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="container-page py-20">
        <div className="relative overflow-hidden rounded-3xl border border-brand-200 bg-gradient-to-br from-brand-600 to-brand-800 px-6 py-14 text-center shadow-glow sm:px-12 dark:border-brand-500/30">
          <div className="pointer-events-none absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_20%_20%,white,transparent_35%),radial-gradient(circle_at_80%_60%,white,transparent_30%)]" aria-hidden />
          <h2 className="relative text-3xl font-bold text-white sm:text-4xl">
            One Tool. Every OS. Every USB.
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-[15px] leading-7 text-brand-100">
            Download the app, point it at an official image, and confirm the drive. No accounts, no
            upsells, no mystery writes.
          </p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <NavButton
              to="/downloads"
              variant="secondary"
              size="lg"
              className="bg-white text-brand-700 hover:bg-brand-50 dark:bg-white dark:text-brand-700"
            >
              <Download className="h-4 w-4" /> Get the app
            </NavButton>
            <ExternalButton
              href={site.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              size="lg"
              variant="outline"
              className="border-white/30 bg-white/10 text-white hover:border-white/60 hover:text-white dark:border-white/30 dark:bg-white/10 dark:text-white"
            >
              <Github className="h-4 w-4" /> Star on GitHub
            </ExternalButton>
          </div>
        </div>
      </section>
    </div>
  );
}
