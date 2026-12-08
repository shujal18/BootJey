export const site = {
  name: "Universal USB Boot Creator",
  shortName: "BootJey",
  tagline: "One Tool. Every OS. Every USB.",
  description:
    "A safe, open-source desktop app for creating bootable USB drives for Windows and Linux.",
  version: "0.1.0",
  // Change these two values to your own GitHub account/repository before publishing.
  githubOwner: "shujal18",
  githubRepo: "bootjey",
  get githubUrl() {
    return `https://github.com/${this.githubOwner}/${this.githubRepo}`;
  },
  get releasesUrl() {
    return `${this.githubUrl}/releases`;
  },
  get issuesUrl() {
    return `${this.githubUrl}/issues`;
  },
  get licenseUrl() {
    return `${this.githubUrl}/blob/main/LICENSE`;
  },
} as const;

export const navLinks = [
  { label: "Home", to: "/" },
  { label: "Features", to: "/features" },
  { label: "Downloads", to: "/downloads" },
  { label: "Documentation", to: "/docs" },
] as const;

export const officialDownloads = [
  {
    name: "Windows 11",
    url: "https://www.microsoft.com/software-download/windows11",
    note: "Official Microsoft download page",
  },
  {
    name: "Windows 10",
    url: "https://www.microsoft.com/software-download/windows10",
    note: "Official Microsoft download page",
  },
  {
    name: "Ubuntu",
    url: "https://ubuntu.com/download/desktop",
    note: "Official Canonical download page",
  },
  {
    name: "Debian",
    url: "https://www.debian.org/download",
    note: "Official Debian download page",
  },
  {
    name: "Fedora",
    url: "https://fedoraproject.org/workstation/download",
    note: "Official Fedora download page",
  },
  {
    name: "Linux Mint",
    url: "https://linuxmint.com/download.php",
    note: "Official Linux Mint download page",
  },
] as const;
