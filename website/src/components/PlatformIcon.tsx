import { siApple, siLinux } from "simple-icons";
import type { PlatformId } from "../lib/releases";

// simple-icons no longer ships a Windows glyph, so the four-pane mark is
// inlined. Apple and Linux paths come from simple-icons (CC0).
const WINDOWS_PATH =
  "M3 5.6 10.4 4.5v7H3v-5.9Zm8.4-1.2L21 3.1v8.4h-9.6V4.4ZM3 12.5h7.4v7L3 18.4v-5.9Zm8.4 0H21v8.4l-9.6-1.3v-7.1Z";

const icons: Record<PlatformId, { path: string; title: string }> = {
  windows: { path: WINDOWS_PATH, title: "Windows" },
  macos: siApple,
  linux: siLinux,
};

export function PlatformIcon({
  platform,
  className = "h-5 w-5",
}: {
  platform: PlatformId;
  className?: string;
}) {
  const icon = icons[platform];
  return (
    <svg
      role="img"
      aria-label={`${icon.title} logo`}
      viewBox="0 0 24 24"
      className={className}
      fill="currentColor"
    >
      <path d={icon.path} />
    </svg>
  );
}
