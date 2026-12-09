import { Download, RefreshCw, ShieldCheck } from "lucide-react";
import { DownloadCard } from "../components/DownloadCard";
import { detectVisitorPlatform, platformLabels } from "../lib/platform";
import { collectDownloads } from "../lib/releases";
import { formatBytes } from "../lib/format";
import { useLatestRelease } from "../lib/useLatestRelease";
import { usePageMeta } from "../lib/usePageMeta";
import { site } from "../lib/site";

export function Downloads() {
  usePageMeta(
    "Downloads",
    "Download BootJey for Windows, macOS, and Linux. Links point to real GitHub Release assets only.",
  );

  const { state, refresh } = useLatestRelease();
  const visitor = detectVisitorPlatform();

  // When there is a release, collect real assets; otherwise null so
  // DownloadCard renders its "Not published yet" state.
  const downloads = state.status === "ready" ? collectDownloads(state.release.assets) : null;
  const version = state.status === "ready" ? state.release.tag_name : null;
  const releaseUrl = state.status === "ready" ? state.release.html_url : site.releasesUrl;

  // OS detection and installer recommendation
  const recommendedInstaller =
    visitor === "unknown" ? null : (downloads?.[visitor]?.[0] ?? null);

  // --- State-Based Rendering ---
  // Loading state
  if (state.status === "loading") {
    return (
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
    );
  }

  // Error state - the API could not be reached or returned an unexpected status.
  if (state.status === "error") {
    return (
      <div className="mx-auto mt-6 max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-white/10 dark:bg-white/[0.03]">
        <ShieldCheck className="mx-auto h-8 w-8 text-slate-400 dark:text-slate-500" />
        <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
          Could not reach the GitHub release API.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={refresh}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white transition hover:bg-brand-500"
          >
            <RefreshCw className="h-4 w-4" /> Try again
          </button>
          <a
            href={site.releasesUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-600 transition hover:border-brand-300 hover:text-brand-600 dark:border-white/10 dark:text-slate-400 dark:hover:border-brand-500/40 dark:hover:text-brand-300"
          >
            Open releases page
          </a>
        </div>
      </div>
    );
  }

  // Empty or ready state - render the download cards. When no public release
  // exists yet the cards show their "Not published yet" state.
  const isPending = state.status === "empty";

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
          </div>
        </div>
      </section>

      <section className="container-page py-14">
        {isPending && (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
            <span>
              No public release has been published yet. Builds appear here as soon as the release
              workflow finishes.
            </span>
            <button
              type="button"
              onClick={refresh}
              className="inline-flex items-center gap-2 rounded-lg border border-amber-300 px-3 py-1.5 text-xs font-semibold transition hover:bg-amber-100 dark:border-amber-500/40 dark:hover:bg-amber-500/20"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Check again
            </button>
          </div>
        )}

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

        {/* Recommendation section - shown when we have a release with a compatible installer */}
        {state.status === "ready" && recommendedInstaller && (
          <div className="mt-8 rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-500/20 dark:bg-emerald-500/10">
            <p className="text-sm font-medium text-emerald-600 dark:text-emerald-300">
              Recommended for {visitor === "unknown" ? "your system" : platformLabels[visitor]}
            </p>
            <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">
              {recommendedInstaller.filename}
              {recommendedInstaller.size > 0 && (
                <span className="text-slate-500 dark:text-slate-400">
                  {" "}
                  · {formatBytes(recommendedInstaller.size)}
                </span>
              )}
            </p>
            {visitor === "linux" && (
              <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300">
                Prefer the DEB on Ubuntu/Debian, the RPM on Fedora/RHEL, or the AppImage
                (run <code className="font-mono">chmod +x</code> first) on other distributions.
              </p>
            )}
            <a
              href={recommendedInstaller.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-3 py-2 text-xs font-semibold text-white shadow-[0_2px_4px_-1px_rgba(37,99,235,0.2)] hover:bg-brand-500"
            >
              <Download className="h-3.5 w-3.5" /> Download now
            </a>
          </div>
        )}
      </section>
    </div>
  );
}
