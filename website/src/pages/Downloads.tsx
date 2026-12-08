import {
  ArrowRight,
  Download,
  PackageOpen,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { DownloadCard } from "../components/DownloadCard";
import { ExternalButton, NavButton } from "../components/Button";
import { detectVisitorPlatform } from "../lib/platform";
import { collectDownloads } from "../lib/releases";
import { useLatestRelease } from "../lib/useLatestRelease";
import { usePageMeta } from "../lib/usePageMeta";
import { site } from "../lib/site";

export function Downloads() {
  usePageMeta(
    "Downloads",
    "Download Universal USB Boot Creator for Windows, macOS, and Linux. Links point to real GitHub Release assets only.",
  );

  const state = useLatestRelease();
  const visitor = detectVisitorPlatform();

  // When there is a release, collect real assets; otherwise null so
  // DownloadCard renders its "Not published yet" state.
  const downloads = state.status === "ready" ? collectDownloads(state.release.assets) : null;
  const version = state.status === "ready" ? state.release.tag_name : null;
  const releaseUrl = state.status === "ready" ? state.release.html_url : site.releasesUrl;

  // Shown when the GitHub API returns an error (e.g. 403 rate limit).
  const errorBanner =
    state.status === "error" && (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-500/25 dark:bg-rose-500/[0.07]">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-300" />
          <div>
            <p className="text-sm font-semibold text-rose-900 dark:text-rose-100">
              Could not reach the GitHub release API
            </p>
            <p className="mt-1 max-w-2xl text-[13px] leading-6 text-rose-800 dark:text-rose-200/80">
              GitHub API responded with {state.message}. This can happen when the anonymous API rate limit is reached. The official releases page is still available.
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

  // Banner shown only when no release exists yet.
  const emptyBanner =
    state.status === "empty" && (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/25 dark:bg-amber-400/[0.07]">
        <div className="flex flex-col sm:flex-row items-start gap-4">
          <div>
            <PackageOpen className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-300" />
            <div>
              <p className="text-sm font-semibold text-amber-900 dark:text-amber-100">
                No public installers have been published yet
              </p>
              <p className="mt-1 max-w-2xl text-[13px] leading-6 text-amber-800 dark:text-amber-200/80">
                This repository has no GitHub Release with downloadable assets. The cards below
                stay disabled until a real release exists. You can build and run the current source
                today.
              </p>
            </div>
          </div>
          <div className="sm:mt-0 sm:w-0">
            <p className="text-sm font-medium text-amber-600 dark:text-amber-300">
              Build from source
            </p>
            <p className="mt-1 text-[12px] leading-5 text-amber-800 dark:text-amber-200/80">
              The desktop app compiles on all platforms. Choose your operating system below
              to see the build requirements and instructions.
            </p>
          </div>
        </div>
        <div className="mt-4 sm:mt-0 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <details>
              <summary className="cursor-pointer text-sm font-medium text-amber-600 dark:text-amber-300">
                Windows 10/11
              </summary>
              <ul className="mt-2 text-[11px] leading-5 text-slate-600 dark:text-slate-400">
                <li>Windows 10 or Windows 11 (64-bit)</li>
                <li>Launch as administrator to write</li>
                <li>USB flash drive of at least the image size</li>
              </ul>
            </details>
          </div>
          <div>
            <details>
              <summary className="cursor-pointer text-sm font-medium text-amber-600 dark:text-amber-300">
                macOS
              </summary>
              <ul className="mt-2 text-[11px] leading-5 text-slate-600 dark:text-slate-400">
                <li>macOS 11 Big Sur or newer</li>
                <li>Intel or Apple Silicon</li>
                <li>Launch with administrator rights to write</li>
              </ul>
            </details>
          </div>
          <div>
            <details>
              <summary className="cursor-pointer text-sm font-medium text-amber-600 dark:text-amber-300">
                Linux
              </summary>
              <ul className="mt-2 text-[11px] leading-5 text-slate-600 dark:text-slate-400">
                <li>Ubuntu, Debian, Fedora, or compatible distribution</li>
                <li>glibc 2.35+ for the published AppImage</li>
                <li>PolicyKit/udisks2 for safe unmounting</li>
              </ul>
            </details>
          </div>
        </div>
        <div className="mt-4 flex flex-col sm:flex-row gap-2">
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
    );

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
              {errorBanner}
              {emptyBanner}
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
    </div>
  );
}