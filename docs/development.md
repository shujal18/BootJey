# Development

## Repository layout

```
bootjey/
├── website/          React + Vite + Tailwind static site (GitHub Pages)
├── desktop/          React UI for the Tauri application
│   └── src-tauri/    Tauri configuration, capabilities, Rust commands
├── crates/
│   └── bootjey-core/ Platform disk access, ISO probing, safety checks, writer
├── docs/             Markdown documentation rendered by the website
├── .github/          CI, release, and Pages workflows
└── README.md
```

The USB logic lives in `bootjey-core`, a plain Rust library with no Tauri dependency. That keeps the
dangerous code testable and reusable, and lets CI run its tests without a display server.

## Prerequisites

| Tool | Version |
| --- | --- |
| Node.js | 20 or newer (22 LTS recommended) |
| npm | 10 or newer |
| Rust | stable, 1.90 or newer (Tauri 2.13 and the opener plugin require it) |
| Tauri prerequisites | see below |

### Linux (Debian/Ubuntu)

```bash
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file \
  libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
```

Fedora equivalents use `webkit2gtk4.1-devel`, `openssl-devel`, `libappindicator-gtk3-devel`, and
`librsvg2-devel`.

### macOS

Install Xcode Command Line Tools:

```bash
xcode-select --install
```

### Windows

Install the Microsoft C++ Build Tools with the "Desktop development with C++" workload, plus
WebView2 (present on Windows 10/11 by default).

## Website

```bash
cd website
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests for release asset matching
npm run build      # type-check + production build into website/dist
```

The site uses a router basename derived from `VITE_BASE`. For a GitHub Pages project site set:

```bash
VITE_BASE=/bootjey/ npm run build
```

`scripts/spa-fallback.mjs` copies `index.html` to `404.html` so deep links work on Pages.

## Desktop application

```bash
cd desktop
npm install
npm run tauri dev
```

`npm run dev` alone opens the UI in a normal browser. There, the backend is unavailable and the app
shows a banner instead of inventing devices. Real detection and writing require the Tauri shell.

Build installers:

```bash
npm run tauri build
```

Artifacts appear under `desktop/src-tauri/target/release/bundle/`.

## Rust core

```bash
cargo test -p bootjey-core
cargo clippy -p bootjey-core --all-targets -- -D warnings
cargo fmt --all -- --check
```

Tests cover:

- ISO probe parsing (synthetic ISO 9660 + El Torito images)
- device path validation and system-disk rejection
- confirmation matching
- chunked writing and SHA-256 verification against a temporary file

Writing to a real block device is **not** exercised in CI. Test that manually on disposable USB
drives, on each platform, before a release. Never run write tests against a disk with data.

## Versioning

The version lives in `desktop/src-tauri/tauri.conf.json`, `desktop/package.json`,
`website/package.json`, and the workspace `Cargo.toml`. Keep them in sync; the release workflow
derives the tag from the Tauri config.

## Code signing

Unsigned builds are fine for local development but produce warnings for users.

### macOS

1. Obtain a Developer ID Application certificate.
2. Export it as a `.p12` and store it in CI secrets.
3. Provide the certificate, password, Apple ID, team ID, and app-specific password to the build.
4. Tauri signs the `.app`, then notarizes and staples the `.dmg`/`.app`.

Never commit certificates or app-specific passwords.

### Windows

1. Obtain a code-signing certificate (OV or EV).
2. Import it into the CI runner or use a cloud signing service.
3. Sign the `.exe` and `.msi` after bundling, with a timestamp server.

Tauri can be configured to sign during bundling. Document the certificate fingerprint in the
release notes so users can verify it.

### Linux

AppImage/DEB/RPM builds are normally unsigned. Publish SHA-256 checksums and, if available, a
detached GPG signature.

## CI

- `.github/workflows/ci.yml` — website tests/build, Rust fmt/clippy/tests on Linux, Windows, and
  macOS, desktop frontend build, Tauri command compilation, and a checksum-helper smoke test
- `.github/workflows/website.yml` — deploy the site to GitHub Pages
- `.github/workflows/release.yml` — build bundles on Windows, macOS (x64 and arm64), and Linux,
  add a macOS PKG, attach SHA-256 manifests, and publish a draft GitHub Release

The release workflow does not fabricate signing. Provide the secrets described above or publish
unsigned artifacts with an explicit note.

To prepare a release, keep the version in sync (see **Versioning**), commit the change, then push a
tag such as `v0.1.0`. The workflow creates a draft release; review the assets and checksums, then
publish it manually. The website reads only published releases.

## Pull requests

- Keep changes focused and explain the safety impact of anything that touches device handling.
- Add a test for new parsing or validation logic.
- Run `npm test`, `cargo test`, `cargo clippy`, and `cargo fmt` before opening a PR.
- Do not commit ISO images, disk images, certificates, or logs.
