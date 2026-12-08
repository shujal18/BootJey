import type { ImageInfo } from "./types";

/** Human labels for the boot metadata returned by the Rust probe. */
export function bootModeLabel(image: ImageInfo): string {
  switch (image.bootModes) {
    case "both":
      return "UEFI + Legacy BIOS";
    case "uefi":
      return "UEFI";
    case "legacy":
      return "Legacy BIOS";
    default:
      return "Unknown";
  }
}

export function imageFlavour(image: ImageInfo): string {
  if (image.volumeLabel) return image.volumeLabel;
  if (image.family && image.family !== "Unknown") return image.family;
  return image.fileName;
}

export function schemeLabel(scheme: string | null | undefined): string {
  if (!scheme) return "No partition table";
  return scheme.toUpperCase();
}

/**
 * The image decides the layout because 0.1 writes it byte-for-byte. Returns a
 * short reason when a scheme choice is impossible.
 */
export function schemeConflict(
  requested: "auto" | "mbr" | "gpt",
  image: ImageInfo | null,
): string | null {
  if (!image || requested === "auto") return null;
  if (!image.partitionScheme) {
    return `This image has no ${requested.toUpperCase()} table, so it will be written as a raw image.`;
  }
  if (image.partitionScheme.toLowerCase() !== requested) {
    return `This image contains a ${image.partitionScheme.toUpperCase()} layout. Writing it as ${requested.toUpperCase()} would corrupt it, so the backend refuses.`;
  }
  return null;
}
