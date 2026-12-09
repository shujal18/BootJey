# Security model

BootJey runs with enough privilege to overwrite a raw block device. That makes
the trust boundary small and explicit.

## Threat model

The app assumes:

- the local user is trusted, but capable of making a destructive mistake
- ISO files are untrusted input and may be malformed or malicious
- the network is not trusted, and is not needed for writing
- local malware with administrator rights can already do anything; the app does not attempt to
  defend against a compromised privileged account

The app is designed to prevent:

- accidental selection of an internal or system disk
- writing before the user explicitly confirms the exact target
- path traversal or command injection through filenames or device identifiers
- remote web content triggering privileged disk operations
- silent success after a failed or unverified write

## Tauri isolation

The desktop UI is a Tauri WebView. It can only call commands that are declared in
`src-tauri/capabilities/*.json`. The capability files in this project allow:

- core app/window/event APIs needed for the UI
- the dialog plugin, for choosing an ISO file
- the opener plugin, for opening official documentation links in the system browser

They do **not** allow:

- shell execution
- arbitrary filesystem access
- arbitrary HTTP requests
- remote URLs loaded into the WebView

No shell plugin is installed. The Rust backend never builds a shell command from user input.

## Command validation

Only a small set of commands is registered. Each one revalidates its inputs:

| Command | Validation |
| --- | --- |
| `list_devices` | No input; returns only devices the platform marks as removable/USB |
| `inspect_image` | Path must exist, be a regular file, and pass size/signature checks |
| `validate_write` | Re-enumerates devices, compares identity and capacity, checks image compatibility |
| `write_image` | Repeats validation, requires matching typed confirmation, then opens the device |
| `cancel_write` | Cancels the active job only; no device path accepted |
| `read_logs` / `clear_logs` | Operate on the app's own log file only |

Device identifiers must match a strict platform pattern:

- Linux: `/dev/sd[a-z]+` or `/dev/mmcblk[0-9]+` (whole disks only)
- macOS: `/dev/r?disk[0-9]+`
- Windows: `\\.\PhysicalDrive[0-9]+`

Paths are never concatenated into shell strings. Platform helpers are invoked with fixed argument
vectors, and identifiers are validated before they are passed as arguments.

## Destructive-operation safeguards

1. System and internal disks are excluded from the target list by the backend.
2. The UI cannot inject a device path that was not returned by enumeration.
3. The user must type the device identifier to enable the write.
4. Immediately before opening the device, enumeration runs again and compares identity, size, and
   removability. Any change aborts the job.
5. The image must fit, and it must not live on the target device.
6. Mounted filesystems are unmounted with platform calls, not `system()`.
7. Writes are chunked and checked for cancellation.
8. Verification reads the written region back and compares SHA-256 digests.
9. Failures and cancellations are reported as failures with the number of bytes written.

These checks are implemented in the Rust backend. Nothing in Settings disables them.

## Privileges

Version 0.1 does not include a setuid or long-running privileged helper. Raw device access requires
elevated rights, requested from the operating system when the app starts:

- Windows: the executable requests administrator level, so UAC prompts on launch
- macOS: the app shows the macOS administrator authorization dialog on launch
- Linux: the app requests root through PolicyKit (`pkexec`), falling back to a terminal `sudo` prompt

The app never reads or stores your password; authentication is handled entirely by the OS. If you
decline the prompt the app still opens in a limited mode, detects permission errors, and explains
the requirement. A future release may move the writer into a narrowly scoped helper process with a
validated request protocol. Until then, the entire app runs elevated for a write and should be
closed afterwards.

This is a real limitation, not a claim of a sandboxed helper.

## Network and data handling

- No account, analytics, or telemetry.
- ISO contents and USB contents are never transmitted.
- The desktop app does not upload logs.
- Website downloads come from GitHub Releases; the site queries the public GitHub API for the
  latest release.
- "Check for updates" opens the GitHub releases page in the system browser. There is no silent
  updater in version 0.1.

## Logging

Logs are written locally in the platform application-data directory. They may contain file paths,
device model names, and error text, but not image contents. Clear them from the Logs page or delete
the file manually.

## Reporting a vulnerability

Do not open a public issue for a security vulnerability. Use the repository's **Security →
Report a vulnerability** flow (GitHub private advisories) with:

- affected version and platform
- a description and reproduction steps
- impact assessment, especially anything that could bypass device validation

Please allow reasonable time for a fix before disclosure.
