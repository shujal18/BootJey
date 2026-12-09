# Installation

BootJey is a desktop application. The website is only the download and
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

---

## Running with Privileges per OS

BootJey writes to raw block devices, so it needs administrator/root rights. When it starts without
them, it asks the operating system for elevation before the main window is usable:

| OS | What you see | If you decline |
| --- | --- | --- |
| Windows | A UAC prompt every time the app starts | The app cannot launch; start it again and accept UAC |
| macOS | The macOS administrator authorization dialog | The app still opens, but writes are blocked until you relaunch and approve |
| Linux | A PolicyKit (pkexec) password dialog, or a terminal `sudo` prompt | The app still opens, but writes are blocked until you relaunch and approve |

### Windows

1. Download the `.exe` (installer) or `.msi` package.
2. Run the installer. SmartScreen may warn about an unsigned build; only continue if you trust the source
   and the published hash matches.
3. **The app installs per-user, but requests administrator level when it launches.** Accept the UAC
   prompt that appears — without it Windows cannot open raw disk handles.
4. If Windows cannot see the USB drive, check **Settings → USB Information** in the app and
   reconnect the device.

### macOS

1. Download the `.dmg` or `.pkg` for your architecture (Universal builds run on both Intel and
   Apple Silicon). The DMG contains an app bundle; the PKG installs it into **Applications**.
2. Open the DMG and drag the app into **Applications**, or run the PKG installer.
3. On first launch, macOS may block an unnotarized build. For a locally built app, right-click →
   **Open**, or allow it in **System Settings → Privacy & Security**.
4. **The app asks for administrator authorization at launch.** Approve it so BootJey can open
   `/dev/rdiskN`. If you decline, the app still opens in a limited mode and the write buttons
   explain why they are disabled.
5. Published macOS builds should eventually be signed with a Developer ID certificate and notarized.
   Signing status is recorded in each release's notes; do not assume it.

### Linux

Choose the package that matches your distribution:

- **DEB** — `sudo apt install ./BootJey_*.deb` (recommended on Ubuntu/Debian)
- **RPM** — `sudo dnf install ./BootJey-*.rpm` (recommended on Fedora/RHEL)
- **AppImage** — portable; mark it executable with `chmod +x ./BootJey_*.AppImage`, then run it.

At launch the app requests root through PolicyKit (`pkexec`). If no graphical authentication agent
is available it opens a terminal and runs `sudo` for you. You can always start it from a terminal:

```sh
sudo ./BootJey_*.AppImage
```

Tauri apps need WebKitGTK at runtime. On minimal distributions install the equivalent of
`libwebkit2gtk-4.1-0` and `libgtk-3-0` if the app does not start.

**Raw device access requires root** or a PolicyKit rule. The startup prompt is the only escalation
path; the app never reads a password itself and never installs a privileged helper. See
[Security model](security.md).

### Summary of Privilege Requirements

| OS | How to Elevate |
|---|---|
| Windows | Accept the UAC prompt when the app launches |
| macOS | Approve the administrator authorization dialog when the app launches |
| Linux | Approve the PolicyKit prompt, or start with `sudo ./BootJey_*.AppImage` |

---

## First run

- No account, sign-in, or network connection is required.
- The app enumerates removable devices locally. Internal system disks are marked and cannot be
  used as write targets.
- Settings and theme preferences are stored locally on your machine.

## Uninstall

- **Windows** — Settings → Apps → BootJey → Uninstall.
- **macOS** — move the app from Applications to the Trash.
- **Linux** — remove the package with your package manager.

Logs live in the platform application-data directory and can be cleared from **Settings → Logs**
before uninstalling.