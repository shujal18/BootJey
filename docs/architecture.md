# Architecture

## Components

```
┌──────────────────────────────┐        ┌──────────────────────────────┐
│  website/                    │        │  desktop/ (React UI)         │
│  static marketing + docs     │        │  Tauri WebView               │
│  GitHub Pages                │        │  invoke() over IPC           │
└──────────────────────────────┘        └──────────────┬───────────────┘
                                                       │ commands
                                        ┌──────────────▼───────────────┐
                                        │  desktop/src-tauri           │
                                        │  command layer, capabilities │
                                        └──────────────┬───────────────┘
                                                       │ Rust API
                                        ┌──────────────▼───────────────┐
                                        │  crates/bootjey-core         │
                                        │  devices · iso · safety      │
                                        │  unmount · writer · verify   │
                                        └──────────────────────────────┘
```

`bootjey-core` has no Tauri dependency. It can be tested with `cargo test` and audited on its own.
The Tauri crate is intentionally thin: deserialize a request, validate it, call the core, forward
progress events.

## Core modules

| Module | Responsibility |
| --- | --- |
| `device` | `DeviceInfo` model and platform enumeration |
| `device/linux` | reads `/sys/block`, `/proc/mounts`, and udev database files; never shells out |
| `device/macos` | `diskutil list -plist` + `diskutil info -plist`, parsed with the `plist` crate |
| `device/windows` | fixed PowerShell queries for `Get-Disk`/`Get-Partition`/`Get-Volume` |
| `iso` | ISO 9660 PVD, El Torito boot catalog, GPT protective MBR, label heuristics |
| `safety` | path pattern validation, system-disk rejection, confirmation matching, revalidation |
| `unmount` | `umount2` on Linux, `diskutil unmountDisk` on macOS, `Dismount-Volume` on Windows |
| `writer` | chunked raw write, progress callback, cancellation, fsync, read-back verification |
| `error` | typed error variants that map to actionable UI messages |

## Tauri commands

| Command | Purpose |
| --- | --- |
| `list_devices` | Enumerate candidate removable devices |
| `inspect_image(path)` | Return size, ISO/El Torito status, labels, scheme, boot modes |
| `validate_write(request)` | Non-destructive preflight: capacity, scheme, confirmation, device identity |
| `write_image(request, channel)` | Revalidate, unmount, write, sync, verify, emit progress |
| `cancel_write` | Set the cancellation flag for the running job |
| `read_logs(limit)` / `clear_logs` | Local log viewer |
| `app_info` | Version, platform, elevation status |

Progress is delivered through a Tauri `Channel<ProgressEvent>` created per call, so a job cannot
leak events into an unrelated window. A mutex-guarded job slot prevents two writes at once.

## Write pipeline

```
validate request
  ├─ image exists, readable, size > 0
  ├─ image scheme/boot modes compatible with requested scheme
  ├─ target path matches platform allowlist
  ├─ capacity >= image size + slack
  └─ typed confirmation == device id
re-enumerate devices
  ├─ device still present
  ├─ same size and identity token
  ├─ still removable, still not a system disk
unmount filesystems on target
open device (raw, write-only)
write 1 MiB chunks
  ├─ cancellation check between chunks
  ├─ progress event (throttled)
flush / fsync
optional verify
  ├─ re-open read-only
  ├─ stream source and target, compare SHA-256
close handles
report WriteReport { bytes_written, verified, duration_ms }
```

On error the writer closes handles, records the bytes written, and returns a typed error. A partial
write is never reported as success.

## Why raw image mode first

A bootable USB drive can be produced in two broad ways:

1. **Raw write** — copy the image byte-for-byte. The partition table, boot code, and filesystem are
   exactly the ones the vendor tested. This is what Rufus' DD mode and `dd` do.
2. **File mode** — create a fresh FAT32/NTFS filesystem and copy files, then install a bootloader.
   This requires filesystem drivers, bootloader extraction, and per-image special cases. It is
   where most "bootable USB" bugs come from.

Version 0.1 implements (1), including hybrid Linux images and Windows ISOs that contain their own
boot structures. The UI labels the strategy and does not offer a fake filesystem mode. MBR/GPT
selection is validated against the image rather than applied by rewriting partition tables.

## Device identity

Each `DeviceInfo` includes a stable identity string built from the platform's serial/model fields
when available, plus capacity. Revalidation compares the identity and size, not just the path, so
reconnecting a different drive to the same port cannot silently redirect a write.

## Failure semantics

- Validation failures happen before any device handle is opened.
- Permission errors are distinguished from write errors.
- Disconnection mid-write surfaces as an I/O error with the bytes completed.
- Verification mismatch marks the job failed even though bytes were written.
- Cancellation marks the job cancelled; the drive is left incomplete and reported as such.

## Non-goals for this version

- A browser-based writer
- Bundling operating-system images
- Searchable catalogs of distro downloads
- Automatic updates with signature verification
- A privileged helper daemon
- Rewriting an ISO's boot layout to a different scheme

Each is either impossible (browser raw writes) or deliberately deferred until it can be implemented
and tested safely.
