import { useCallback, useEffect, useState } from "react";
import { site } from "./site";
import type { GithubRelease } from "./releases";

export type ReleaseState =
  | { status: "loading" }
  | { status: "ready"; release: GithubRelease }
  | { status: "empty" }
  | { status: "error"; message: string };

export type LatestRelease = {
  state: ReleaseState;
  /** Clears the cached result and fetches again. */
  refresh: () => void;
};

const CACHE_KEY = "bootjey-release-cache-v1";
// Short TTL so a freshly published release shows up without a hard reload.
const CACHE_TTL_MS = 60 * 1000;

type CachedRelease = { fetchedAt: number; release: GithubRelease | null };

function readCache(): CachedRelease | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedRelease;
    if (Date.now() - parsed.fetchedAt > CACHE_TTL_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(release: GithubRelease | null) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ fetchedAt: Date.now(), release }));
  } catch {
    // Session storage is optional.
  }
}

function clearCache() {
  try {
    sessionStorage.removeItem(CACHE_KEY);
  } catch {
    // Session storage is optional.
  }
}

/**
 * Reads the latest published GitHub release. A 404 is a normal state: it means
 * no public release exists yet, and the UI must not invent download links.
 */
export function useLatestRelease(): LatestRelease {
  const [state, setState] = useState<ReleaseState>({ status: "loading" });
  // Bumping this re-runs the effect when the user asks for a refresh.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Cached data is only used for the initial load, never after a refresh.
    if (attempt === 0) {
      const cached = readCache();
      if (cached) {
        setState(
          cached.release
            ? { status: "ready", release: cached.release }
            : { status: "empty" },
        );
        return;
      }
    }

    const controller = new AbortController();
    const url = `https://api.github.com/repos/${site.githubOwner}/${site.githubRepo}/releases/latest`;

    fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/vnd.github+json" },
    })
      .then(async (response) => {
        if (response.status === 404) {
          writeCache(null);
          setState({ status: "empty" });
          return;
        }
        if (!response.ok) {
          throw new Error(`GitHub API responded with ${response.status}`);
        }
        const release = (await response.json()) as GithubRelease;
        writeCache(release);
        setState({ status: "ready", release });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message = error instanceof Error ? error.message : "Could not load releases";
        setState({ status: "error", message });
      });

    return () => controller.abort();
  }, [attempt]);

  const refresh = useCallback(() => {
    clearCache();
    setState({ status: "loading" });
    setAttempt((value) => value + 1);
  }, []);

  return { state, refresh };
}
