export type PlatformId = "windows" | "macos" | "linux";
export type ArchId = "x64" | "arm64" | "universal" | "unknown";
export type AssetKind = "installer" | "signature" | "checksum" | "metadata";

export type GithubAsset = {
  name: string;
  size: number;
  browser_download_url: string;
  content_type?: string;
};

export type GithubRelease = {
  tag_name: string;
  name: string | null;
  body: string | null;
  html_url: string;
  published_at: string;
  prerelease: boolean;
  draft: boolean;
  assets: GithubAsset[];
};

export type ClassifiedAsset = {
  platform: PlatformId;
  arch: ArchId;
  kind: AssetKind;
  filename: string;
  size: number;
  url: string;
};

export type PlatformDownloads = Record<PlatformId, ClassifiedAsset[]>;

const INSTALLER_EXTENSIONS: Record<string, { platform: PlatformId; kind: AssetKind }> = {
  exe: { platform: "windows", kind: "installer" },
  msi: { platform: "windows", kind: "installer" },
  dmg: { platform: "macos", kind: "installer" },
  pkg: { platform: "macos", kind: "installer" },
  appimage: { platform: "linux", kind: "installer" },
  deb: { platform: "linux", kind: "installer" },
  rpm: { platform: "linux", kind: "installer" },
};

function extensionOf(filename: string): string {
  const dot = filename.lastIndexOf(".");
  return dot === -1 ? "" : filename.slice(dot + 1).toLowerCase();
}

function archOf(filename: string): ArchId {
  const name = filename.toLowerCase();
  // Architecture tokens must stand alone, so a bare substring search cannot
  // accidentally match part of the product name or another token.
  if (/(^|[^a-z0-9])(aarch64|arm64|armv8)([^a-z0-9]|$)/.test(name)) return "arm64";
  if (/(^|[^a-z0-9])(x86_64|x64|amd64)([^a-z0-9]|$)/.test(name)) return "x64";
  if (/(^|[^a-z0-9])universal([^a-z0-9]|$)/.test(name)) return "universal";
  return "unknown";
}

/**
 * Turns a release asset into a typed download, or returns null when the file
 * is a signature, checksum, updater manifest, or an unrelated archive.
 * Never fabricates a URL: the value always comes from the GitHub API.
 */
export function classifyAsset(asset: GithubAsset): ClassifiedAsset | null {
  const ext = extensionOf(asset.name);
  const name = asset.name.toLowerCase();

  if (/(\.sig|\.sha256|\.sha512|\.asc|\.txt|\.json|\.yml|\.yaml|\.blockmap)$/.test(name)) {
    const kind: AssetKind = /\.(sig|asc)$/.test(name)
      ? "signature"
      : /\.(sha256|sha512)$/.test(name)
        ? "checksum"
        : "metadata";
    return {
      platform: platformFromName(name),
      arch: archOf(asset.name),
      kind,
      filename: asset.name,
      size: asset.size,
      url: asset.browser_download_url,
    };
  }

  const installer = INSTALLER_EXTENSIONS[ext];
  if (!installer) return null;

  return {
    platform: installer.platform,
    kind: installer.kind,
    arch: archOf(asset.name),
    filename: asset.name,
    size: asset.size,
    url: asset.browser_download_url,
  };
}

function platformFromName(name: string): PlatformId {
  if (/(windows|win32|win64|\.exe|\.msi)/.test(name)) return "windows";
  if (/(macos|darwin|osx|\.dmg|\.pkg)/.test(name)) return "macos";
  return "linux";
}

const ARCH_PREFERENCE: Record<PlatformId, ArchId[]> = {
  // macOS ships both Apple Silicon and Intel builds; prefer Apple Silicon but
  // keep Intel visible under "Other builds". Linux and Windows published builds
  // are x64 today.
  windows: ["x64", "arm64", "unknown"],
  macos: ["universal", "arm64", "x64", "unknown"],
  linux: ["x64", "arm64", "unknown"],
};

/**
 * Package format preference per platform. On Linux a native package is a much
 * better default than an AppImage: the package manager installs it into the
 * menu and AppImages need an extra `chmod +x` before they can run.
 */
const FORMAT_PREFERENCE: Record<PlatformId, string[]> = {
  windows: ["exe", "msi"],
  macos: ["dmg", "pkg"],
  linux: ["deb", "rpm", "appimage"],
};

function formatRank(platform: PlatformId, filename: string): number {
  const rank = FORMAT_PREFERENCE[platform].indexOf(extensionOf(filename));
  return rank === -1 ? Number.MAX_SAFE_INTEGER : rank;
}

/** Groups installer assets per platform and picks one preferred build each. */
export function collectDownloads(assets: GithubAsset[]): PlatformDownloads {
  const result: PlatformDownloads = { windows: [], macos: [], linux: [] };
  for (const asset of assets) {
    const classified = classifyAsset(asset);
    if (!classified || classified.kind !== "installer") continue;
    result[classified.platform].push(classified);
  }
  for (const platform of Object.keys(result) as PlatformId[]) {
    const preference = ARCH_PREFERENCE[platform];
    result[platform].sort((a, b) => {
      const pref = preference.indexOf(a.arch) - preference.indexOf(b.arch);
      if (pref !== 0) return pref;
      const format = formatRank(platform, a.filename) - formatRank(platform, b.filename);
      return format !== 0 ? format : a.filename.localeCompare(b.filename);
    });
  }
  return result;
}

/** Returns the best single installer for a platform, if the release has one. */
export function primaryDownload(
  downloads: PlatformDownloads,
  platform: PlatformId,
): ClassifiedAsset | null {
  return downloads[platform][0] ?? null;
}

/** Finds a checksum/signature file that matches an installer filename. */
export function findCompanion(
  assets: GithubAsset[],
  installerName: string,
  kinds: AssetKind[],
): ClassifiedAsset | null {
  const candidates = assets
    .map(classifyAsset)
    .filter((asset): asset is ClassifiedAsset => asset !== null)
    .filter((asset) => kinds.includes(asset.kind))
    .filter((asset) => asset.filename.includes(installerName));

  return candidates[0] ?? null;
}
