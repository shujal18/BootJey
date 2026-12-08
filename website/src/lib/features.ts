import {
  Activity,
  Cpu,
  Disc3,
  FileCheck2,
  Globe,
  Laptop,
  Layers,
  RefreshCw,
  ShieldCheck,
  Terminal,
  TriangleAlert,
  Usb,
  type LucideIcon,
} from "lucide-react";

export type Feature = {
  icon: LucideIcon;
  title: string;
  description: string;
  tag?: string;
};

export const homeFeatures: Feature[] = [
  {
    icon: Layers,
    title: "MBR and GPT partition support",
    description:
      "Choose the scheme your firmware expects, with a plain-language explanation and a recommendation based on the selected image.",
  },
  {
    icon: Disc3,
    title: "Windows and Linux images",
    description:
      "Write official Windows 10/11, Ubuntu, Debian, Fedora, Linux Mint, and other compatible ISO images.",
  },
  {
    icon: Cpu,
    title: "UEFI and Legacy BIOS",
    description:
      "See which firmware modes the image supports before you write, and pick the boot mode that matches your machine.",
  },
  {
    icon: Usb,
    title: "Real USB detection",
    description:
      "Reads removable drives from the operating system and refuses to list internal system disks as ordinary targets.",
  },
  {
    icon: Activity,
    title: "Honest progress",
    description:
      "Live byte counts, write throughput, and verification progress reported by the writer — never a cosmetic animation.",
  },
  {
    icon: ShieldCheck,
    title: "Verify before you boot",
    description:
      "Optionally re-read the written data and compare SHA-256 hashes so a bad flash is caught before it matters.",
  },
];

export const extraFeatures: Feature[] = [
  {
    icon: FileCheck2,
    title: "ISO validation",
    description:
      "Checks accessibility, size, ISO 9660 signatures, El Torito boot records, and available target capacity.",
  },
  {
    icon: TriangleAlert,
    title: "Clear error reporting",
    description:
      "Actionable messages for disconnected drives, permission failures, corrupt images, and verification mismatches.",
  },
  {
    icon: Laptop,
    title: "Cross-platform desktop app",
    description:
      "Native Tauri applications for Windows, macOS, and Linux with platform-appropriate disk handling.",
  },
  {
    icon: Globe,
    title: "Official image links",
    description:
      "No copyrighted operating system images are bundled. Every distro entry links to its official download page.",
  },
  {
    icon: RefreshCw,
    title: "Safe recovery",
    description:
      "Interrupted writes fail closed, release handles, and tell you exactly what state the drive is in.",
  },
  {
    icon: Terminal,
    title: "Open source, auditable",
    description:
      "The Rust writing engine and Tauri permissions are public. Review exactly what runs with elevated privileges.",
  },
];

export const allFeatures: Feature[] = [...homeFeatures, ...extraFeatures];
