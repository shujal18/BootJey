import {
  AlertCircle,
  ArrowRight,
  Download,
  FileCheck2,
  Github,
  PackageOpen,
  RefreshCw,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { DownloadCard } from "../components/DownloadCard";
import { Badge, SectionHeading } from "../components/SectionHeading";
import { ExternalButton, NavButton } from "../components/Button";
import { detectVisitorPlatform } from "../lib/platform";
import { collectDownloads } from "../lib/releases";
import { useLatestRelease, type ReleaseState } from "../lib/useLatestRelease";
import { formatDate } from "../lib/format";
import { site } from "../lib/site";
import { usePageMeta } from "../lib/usePageMeta";

const checksumCommands = [
  { platform: "Linux", command: "sha256sum -c SHA256SUMS-linux-x64.txt" },
  { platform: "macOS", command: "shasum -a 256 -c SHA256SUMS-macos-arm64.txt" },
  {
    platform: "Windows",
    command: "Get-FileHash .\\<installer>.exe -Algorithm SHA256",
  },
];

function StatusBanner({ state }: { state: ReleaseState }) {
  if (state.status === "loading") {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-400">
        <RefreshCw className="h-4 w-4 animate-spin" />
        Checking the latest GitHub release…
      </div>
    );
  }

  if (state.status === "ready") {
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm dark:border-emerald-500/20 dark:bg-emerald-500/[0.07]">
        <Badge tone="green">
          <ShieldCheck className="h-3 w-3" /> Published release
        </Badge>
        <span className="font-mono font-semibold text-emerald-900 dark:text-emerald-200">
          {state.release.tag_name}
        </span>
        <span className="text-emerald-700 dark:text-emerald-300/80">
          published {formatDate(state.release.published_at)}
        </span>
        <a
          href={state.release.html_url}
          target="_blank"
          rel="noopener noreferrer"
          className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
        >
          Full release <ArrowRight className="h-3 w-3" />
        </a>
      </div>
    );
  }

  if (state.status === "empty") {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/25 dark:bg-amber-400/[0.07]">
        <div className="flex items-start gap-3">
          <PackageOpen className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-300" />
          <div>
            <p className="text-sm font-semibold text-amber-900 dark:text-amber-100">
              No public installers have been published yet
            </p>
            <p className="mt-1 max-w-2xl text-[13px] leading-6 text-amber-800 dark:text-amber-200/80">
              This repository has no GitHub Release with downloadable assets. Rather than show dead
              buttons or invented links, the cards below stay disabled until a real release exists.
              You can build and run the current source today.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <NavButton to="/docs/development" size="sm" variant="secondary">
                Build from source <ArrowRight className="h-3.5 w-3.5" />
              </NavButton>
              <ExternalButton
                href={`${site.githubUrl}/actions`}
                target="_blank"
                rel="noopener noreferrer"
                size="sm"
                variant="outline"
                className="bg-white/60 dark:bg-transparent"
              >
                View CI runs
              </ExternalButton>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-500/25 dark:bg-rose-500/[0.07]">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-300" />
        <div>
          <p className="text-sm font-semibold text-rose-900 dark:text-rose-100">
            Could not reach the GitHub release API
          </p>
          <p className="mt-1 max-w-2xl text-[13px] leading-6 text-rose-800 dark:text-rose-200/80">
            {state.message}. This can happen when the anonymous API rate limit is reached. The
            official releases page is still available.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-rose-600 px-3.5 text-[13px] font-semibold text-white hover:bg-rose-500"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Retry
            </button>
            <ExternalButton
              href={site.releasesUrl}
              target="_blank"
              rel="noopener noreferrer"
              size="sm"
              variant="outline"
              className="bg-white/60 dark:bg-transparent"
            >
              Open releases page
            </ExternalButton>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Downloads() {
  usePageMeta(
    "Downloads",
    "Download Universal USB Boot Creator for Windows, macOS, and Linux. Links point to real GitHub Release assets only.",
  );

  const state = useLatestRelease();
  const visitor = detectVisitorPlatform();

  const downloads =
    state.status === "ready" ? collectDownloads(state.release.assets) : null;
  const version = state.status === "ready" ? state.release.tag_name : null;
  const releaseUrl = state.status === "ready" ? state.release.html_url : site.releasesUrl;

  return (
    <div>
      <section className="relative overflow-hidden border-b border-slate-200 dark:border-white/[0.06]">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-60" aria-hidden />
        <div className="container-page py-16 sm:py-20">
          <div className="max-w-3xl">
            <p className="eyebrow">
              <Download className="h-3.5 w-3.5" /> Downloads
            </p>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl">
              Install it <span className="gradient-text">natively</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 dark:text-slate-400">
              The desktop app performs every disk operation locally. Pick your platform, check the
              requirements, and download from the official GitHub release.
            </p>
            <div className="mt-6">
              <StatusBanner state={state} />
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-14">
        {state.status === "loading" ? (
          <div className="grid gap-5 md:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <div key={index} className="card h-[430px] animate-pulse p-6">
                <div className="h-12 w-12 rounded-2xl bg-slate-200 dark:bg-white/10" />
                <div className="mt-6 h-5 w-28 rounded bg-slate-200 dark:bg-white/10" />
                <div className="mt-3 h-3 w-40 rounded bg-slate-100 dark:bg-white/5" />
                <div className="mt-8 h-11 w-full rounded-xl bg-slate-100 dark:bg-white/5" />
                <div className="mt-6 space-y-2">
                  <div className="h-3 w-full rounded bg-slate-100 dark:bg-white/5" />
                  <div className="h-3 w-4/5 rounded bg-slate-100 dark:bg-white/5" />
                  <div className="h-3 w-3/4 rounded bg-slate-100 dark:bg-white/5" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-3">
            <DownloadCard
              platform="windows"
              asset={downloads?.windows[0] ?? null}
              alternatives={downloads?.windows.slice(1) ?? []}
              version={version}
              releaseUrl={releaseUrl}
              isDetected={visitor === "windows"}
            />
            <DownloadCard
              platform="macos"
              asset={downloads?.macos[0] ?? null}
              alternatives={downloads?.macos.slice(1) ?? []}
              version={version}
              releaseUrl={releaseUrl}
              isDetected={visitor === "macos"}
            />
            <DownloadCard
              platform="linux"
              asset={downloads?.linux[0] ?? null}
              alternatives={downloads?.linux.slice(1) ?? []}
              version={version}
              releaseUrl={releaseUrl}
              isDetected={visitor === "linux"}
            />
          </div>
        )}

        <p className="mt-5 flex items-start gap-2 text-xs leading-5 text-slate-500 dark:text-slate-500">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          Buttons are populated from the GitHub Releases API. If an asset is missing, its button is
          disabled — this site never substitutes a placeholder download link.
        </p>
      </section>

      {state.status === "ready" && state.release.body && (
        <section className="container-page pb-14">
          <div className="card p-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-semibold">Release notes · {state.release.tag_name}</h2>
              <a
                href={state.release.html_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300"
              >
                Open on GitHub
              </a>
            </div>
            <div className="prose-docs mt-4 max-h-96 overflow-y-auto pr-2 text-[13px] leading-6">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{state.release.body}</ReactMarkdown>
            </div>
          </div>
        </section>
      )}

      <section className="border-y border-slate-200 bg-white py-16 dark:border-white/[0.06] dark:bg-white/[0.02]">
        <div className="container-page grid gap-10 lg:grid-cols-2">
          <div>
            <SectionHeading
              align="left"
              eyebrow="Provenance"
              title="Verify what you downloaded"
              description="Release builds should be checked against the hash published with the asset. Hash files appear next to installers when the maintainer publishes them; they are not fabricated here."
            />
            <div className="mt-6 space-y-3">
              {checksumCommands.map((item) => (
                <div key={item.platform}>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {item.platform}
                  </p>
                  <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-ink-900 px-4 py-3 font-mono text-[11px] text-slate-200 dark:border-white/10">
                    <code>{item.command}</code>
                  </pre>
                </div>
              ))}
            </div>
          </div>

          <div>
            <SectionHeading
              align="left"
              eyebrow="From source"
              title="Build it yourself"
              description="Every release is reproducible from the repository. Use the documented toolchain and platform dependencies."
            />
            <pre className="mt-6 overflow-x-auto rounded-xl border border-slate-800 bg-ink-900 px-4 py-4 font-mono text-[12px] leading-6 text-slate-200 dark:border-white/10">
              <code>{`git clone ${site.githubUrl}.git
cd ${site.githubRepo}/desktop
npm install
npm run tauri build`}</code>
            </pre>
            <div className="mt-4 flex flex-wrap gap-2">
              <NavButton to="/docs/development" variant="outline" size="sm">
                <Terminal className="h-3.5 w-3.5" /> Development guide
              </NavButton>
              <ExternalButton
                href={site.releasesUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="ghost"
                size="sm"
              >
                <Github className="h-4 w-4" /> All releases
              </ExternalButton>
            </div>
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-[12px] leading-5 text-slate-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-400">
              <p className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
                <FileCheck2 className="h-4 w-4 text-brand-500" /> Code signing
              </p>
              <p className="mt-1.5">
                Windows and macOS distributions should be signed and notarized before they are
                presented as trusted installers. Signing status is recorded in each release's notes;
                this page does not claim a signature that is not published.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-14">
        <SectionHeading
          align="left"
          eyebrow="Before you install"
          title="What the app needs"
          description="Writing a drive is the only destructive operation. Version 0.1 has no privileged helper, so the whole app must be launched elevated."
        />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: "Elevation, briefly",
              text: "Version 0.1 must be started with administrator/root rights. There is no in-app helper or silent escalation.",
            },
            {
              title: "A real USB drive",
              text: "Removable media with enough capacity for the image. Internal disks are filtered from the target list.",
            },
            {
              title: "An official ISO",
              text: "Windows, Ubuntu, Debian, Fedora, Linux Mint, or another compatible hybrid image.",
            },
            {
              title: "No network required",
              text: "After installation, writing works offline. The app does not upload images or telemetry.",
            },
          ].map((item) => (
            <div key={item.title} className="card p-5">
              <h3 className="text-sm font-semibold">{item.title}</h3>
              <p className="mt-1.5 text-[12px] leading-5 text-slate-600 dark:text-slate-400">
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
