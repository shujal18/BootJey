# BootJey

**One Tool. Every OS. Every USB.**

BootJey is a free, open-source desktop application for writing ISO and raw/hybrid
images to USB drives and SD cards on Windows, macOS, and Linux. It validates the image and the target
before writing, reports real progress, and can verify the result with SHA-256.

- Website: [shujal18.github.io/bootjey](https://shujal18.github.io/bootjey/)
- Downloads: [GitHub Releases](https://github.com/shujal18/bootjey/releases)
- Documentation: [`docs/`](docs/)
- License: [MIT](LICENSE)

> The repository owner and name above are placeholders. If you fork the project, update
> `website/src/lib/site.ts` and `desktop/src/lib/links.ts` before publishing.

## Project status

This is **v0.1.11**, an early release. The browser website and desktop UI are complete, the core
library is tested, and the raw-image writing path is implemented. Platform installers are built by
the release workflow; code signing and notarization require certificates that are not included in
this repository.

| Area | Status |
| --- | --- |
| Marketing site and documentation | Complete |
| Desktop UI and navigation | Complete |
| Removable device detection | Implemented per platform; Linux tested locally, Windows/macOS need manual hardware testing |
| ISO/raw image probing | Implemented for ISO 9660, El Torito, MBR, and GPT |
| Raw/hybrid image writing | Implemented with cancellation, flush, and SHA-256 verification |
| File-copy mode / bootloader authoring | **Not implemented** — clearly refused, never simulated |
| Formatting or repartitioning | **Not implemented** — the image's own layout is written |
| Signed Windows/macOS installers | Not configured; see [`docs/development.md`](docs/development.md) |

Nothing in the app fabricates devices, progress, or success. When a feature is unavailable, the UI
says so.

## Features

- Detects removable devices through the operating system and hides internal/system disks.
- Probes ISO 9660, El Torito, UEFI/legacy boot records, and MBR/GPT partition tables.
- Selects automatic, MBR, or GPT handling and refuses a forced scheme that contradicts the image.
- Writes the image byte-for-byte with chunked progress, cancellation, and a final flush.
- Reads the written region back to verify its SHA-256 digest.
- Requires an explicit confirmation step and a typed device identifier.
- Re-enumerates the target immediately before a destructive write.
- Keeps an optional local log; images and drive contents are never uploaded.
- Responsive UI with light, dark, and system themes.

## Supported platforms

| Platform | Architectures | Packages |
| --- | --- | --- |
| Windows 10 / 11 | x64 | EXE (NSIS) and MSI |
| macOS | Intel (x86_64) and Apple Silicon (aarch64) | DMG and PKG |
| Linux | x86_64 | AppImage, DEB, and RPM (Ubuntu/Debian/Fedora) |

Linux ARM builds are not currently published.

## Safety model

Writing an image destroys the previous contents of the target drive. The app therefore:

1. Lists only removable devices and rejects system or fixed disks, including their mount points.
2. Requires the user to type the exact device identifier in the confirmation dialog.
3. Re-runs full validation against freshly enumerated devices directly before writing.
4. Refuses an MBR/GPT selection that does not match the image's actual partition table.
5. Runs the write as a single guarded job and reports cancellation or partial writes as failures.
6. Verifies the written data when verification is enabled.

The app asks the operating system for the privileges needed to access raw devices when it starts
(UAC on Windows, administrator authorization on macOS, PolicyKit or `sudo` on Linux). It detects
permission errors, explains them if you decline, and never reads your password or installs a
privileged helper. See [`docs/security.md`](docs/security.md) for the full model.

## How it works

The UI talks to a thin Tauri command layer, which calls [`bootjey-core`](crates/bootjey-core), a
plain Rust library with no Tauri dependency:

```
website/                   React + Vite + Tailwind marketing site and docs
desktop/                   React UI for the Tauri application
desktop/src-tauri/         Tauri configuration, capabilities, and Rust commands
crates/bootjey-core/       Device discovery, image probing, safety checks, writing
docs/                      Markdown documentation rendered by the website
.github/                   CI, Pages deployment, and release workflows
```

`bootjey-core` is unit-tested on synthetic images and temporary files. Tests never write to a real
device. Manual hardware testing on disposable drives is required before each release.

## Build from source

### Prerequisites

- Node.js 20 or newer
- Rust stable 1.90 or newer
- Tauri system prerequisites for your platform (WebView2, WebKitGTK, Xcode Command Line Tools)

Full instructions, including Linux packages and platform notes, are in
[`docs/development.md`](docs/development.md).

### Website

```bash
cd website
npm install
npm test
npm run build
```

### Desktop application

```bash
cd desktop
npm install
npm run tauri dev     # real desktop app
npm run build         # frontend-only build
npm run tauri build   # platform installers
```

Running `npm run dev` alone opens the frontend in a browser. Device detection and writing are
unavailable there; the app shows a backend-unavailable notice instead of fake devices.

### Rust core

```bash
cargo test -p bootjey-core
cargo clippy -p bootjey-core --all-targets -- -D warnings
cargo fmt --all -- --check
```

## Documentation

- [Installation](docs/installation.md)
- [Usage](docs/usage.md)
- [MBR vs GPT](docs/mbr-vs-gpt.md)
- [Troubleshooting](docs/troubleshooting.md)
- [Security](docs/security.md)
- [Architecture](docs/architecture.md)
- [Development](docs/development.md)

## Releases and downloads

Published builds are attached to [GitHub Releases](https://github.com/shujal18/bootjey/releases)
by the release workflow. The website queries the GitHub Releases API and links only to assets that
actually exist. If no release is published, the download page says so and offers build-from-source
instructions instead of placeholder links.

Release notes identify the version, architecture, package format, and requirements. Builds are
unsigned unless the notes say otherwise, so Windows SmartScreen and macOS Gatekeeper may warn.

## Contributing

Contributions are welcome. Read [`CONTRIBUTING.md`](CONTRIBUTING.md) and the safety notes before
changing device handling. Do not test destructive writes on a disk containing data.

## License

[MIT](LICENSE). Apple and Linux logos used on the website come from
[simple-icons](https://simpleicons.org/) (CC0). This project is not affiliated with Microsoft,
Apple, Canonical, Debian, Fedora, or any other operating-system vendor.
