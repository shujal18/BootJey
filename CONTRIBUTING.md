# Contributing

Thanks for helping improve Universal USB Boot Creator. This project writes directly to disks, so
correctness and safety matter more than speed of merge.

## Before you start

- Read [`docs/security.md`](docs/security.md), [`docs/architecture.md`](docs/architecture.md), and
  [`docs/mbr-vs-gpt.md`](docs/mbr-vs-gpt.md).
- Check existing issues before opening a new one.
- For security vulnerabilities, **do not open a public issue**. Follow [`SECURITY.md`](SECURITY.md).

## Development setup

```bash
# Website
cd website
npm install
npm test
npm run build

# Desktop frontend
cd desktop
npm install
npm run build

# Rust core
cargo test -p bootjey-core
cargo clippy -p bootjey-core --all-targets -- -D warnings
cargo fmt --all -- --check
```

The full Tauri build requires the system prerequisites listed in
[`docs/development.md`](docs/development.md). `npm run dev` in `desktop/` only starts the frontend;
the backend is unavailable in a normal browser and the UI will say so.

## Guidelines

- Keep changes focused. Separate refactors from behavior changes.
- Follow the style and structure of the surrounding code.
- Add tests for new parsing, validation, device-filtering, or writer behavior.
- Never fake device detection, progress, verification, or release assets.
- Do not add telemetry, remote image uploads, or silent privilege escalation.
- Do not build shell commands from unvalidated user input.
- Keep MBR/GPT behavior honest: an image's partition table cannot be invented by the app.
- Treat any change to `crates/bootjey-core/src/safety.rs` or `writer.rs` as safety-critical; explain
  the threat model in the pull request.

## Testing destructive code

Unit tests must not touch real block devices. If you manually test writing:

- Use a disposable USB drive or SD card with no important data.
- Double-check the device path and size before confirming.
- Test cancellation and failure paths, not only successful writes.
- State in the pull request which operating systems and hardware you tested. Do not claim testing
  you did not perform.

## Pull requests

- Describe the problem, the change, and the safety impact.
- Include commands run and their results.
- Update documentation when behavior, requirements, or limitations change.
- Do not commit ISO or disk images, certificates, private keys, logs, or `.env` files.
- Keep the version in sync across `desktop/src-tauri/tauri.conf.json`, `desktop/package.json`,
  `website/package.json`, and the workspace `Cargo.toml` when preparing a release.

By contributing, you agree that your contribution is licensed under the project's MIT license.
