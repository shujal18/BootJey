# Installation

Universal USB Boot Creator is a desktop application. The website is only the download and
documentation portal — browsers cannot partition block devices, so there is no web version of the
writer.

## Requirements

| Platform | Supported versions | Notes |
| --- | --- | --- |
| Windows | Windows 10, Windows 11 (64-bit) | The app must be launched as administrator to write |
| macOS | macOS 11 Big Sur or newer | Intel and Apple Silicon; the app must be launched with administrator rights to write |
| Linux | Ubuntu, Debian, Fedora, and compatible distributions | AppImage needs glibc 2.35+ (published build); PolicyKit/udisks2 recommended |

You also need a USB flash drive at least as large as the image you intend to write. A drive is
erased completely, including all existing partitions.

## Where to download

Use the **Downloads** page. Installer buttons are filled from the GitHub Releases API and point to
real release assets. If the project has no published release, the buttons remain disabled and the
page tells you so instead of linking to a placeholder.

Never download installers from unofficial mirrors. If a checksum or signature file is published
with a release, verify it before running the installer.

## Windows

1. Download the `.exe` (installer) or `.msi` package.
2. Run it. SmartScreen may warn about an unsigned build; only continue if you trust the source and
   the published hash matches.
3. The app installs per-user. Version 0.1 does not raise a UAC prompt by itself: right-click the
   app and choose **Run as administrator** before writing. If raw device access is denied, the write
   fails cleanly without touching the device.
4. If Windows cannot see the USB drive, check **Settings → USB Information** in the app and
   reconnect the device.

## macOS

1. Download the `.dmg` or `.pkg` for your architecture (Universal builds run on both Intel and
   Apple Silicon). The DMG contains an app bundle; the PKG installs it into **Applications**.
2. Open the DMG and drag the app into **Applications**, or run the PKG installer.
3. On first launch, macOS may block an unnotarized build. For a locally built app, right-click →
   **Open**, or allow it in **System Settings → Privacy & Security**.
4. Writing `/dev/rdiskN` requires administrator rights. Version 0.1 does not prompt from inside the
   app; quit it and relaunch with elevated rights before writing.

Published macOS builds should eventually be signed with a Developer ID certificate and notarized.
Signing status is recorded in each release's notes; do not assume it.

## Linux

Choose the package that matches your distribution:

- **AppImage** — portable; mark it executable (`chmod +x`) and run it.
- **DEB** — `sudo apt install ./Universal-USB-Boot-Creator_*.deb`
- **RPM** — `sudo dnf install ./Universal-USB-Boot-Creator-*.rpm`

Tauri apps need WebKitGTK at runtime. On minimal distributions install the equivalent of
`libwebkit2gtk-4.1-0` and `libgtk-3-0` if the app does not start.

Raw device access normally requires root or a PolicyKit rule. Version 0.1 asks you to relaunch the
application with elevated privileges before writing; it never silently escalates. See
[Security model](security.md).

## First run

- No account, sign-in, or network connection is required.
- The app enumerates removable devices locally. Internal system disks are marked and cannot be
  used as write targets.
- Settings and theme preferences are stored locally on your machine.

## Uninstall

- **Windows** — Settings → Apps → Universal USB Boot Creator → Uninstall.
- **macOS** — move the app from Applications to the Trash.
- **Linux** — remove the package with your package manager.

Logs live in the platform application-data directory and can be cleared from **Settings → Logs**
before uninstalling.
