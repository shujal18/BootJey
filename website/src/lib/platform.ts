import type { PlatformId } from "./releases";

export type VisitorPlatform = PlatformId | "unknown";

/** Best-effort detection used only to highlight a download card. */
export function detectVisitorPlatform(): VisitorPlatform {
  if (typeof navigator === "undefined") return "unknown";
  const nav = navigator as Navigator & {
    userAgentData?: { platform?: string };
  };
  const hint = `${nav.userAgentData?.platform ?? ""} ${nav.userAgent ?? ""} ${nav.platform ?? ""}`.toLowerCase();
  if (/win/.test(hint)) return "windows";
  if (/mac|darwin|iphone|ipad/.test(hint)) return "macos";
  if (/linux|x11|android/.test(hint)) return "linux";
  return "unknown";
}

export const platformLabels: Record<PlatformId, string> = {
  windows: "Windows",
  macos: "macOS",
  linux: "Linux",
};

export const archLabels: Record<string, string> = {
  x64: "x64 (64-bit)",
  arm64: "ARM64",
  universal: "Universal (Intel + Apple Silicon)",
  unknown: "Architecture listed in filename",
};
