// @ts-nocheck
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