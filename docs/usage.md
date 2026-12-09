# Usage guide

This guide walks through creating a bootable USB drive. The same flow applies on Windows, macOS,
and Linux. The app asks the operating system for administrator/root rights when it starts.

> **Warning:** writing an image erases the selected drive completely. Back up anything you care
> about before you start.

## 1. Download an image from an official source

Images are not bundled with the application. Use the vendor's own download page:

- [Windows 11](https://www.microsoft.com/software-download/windows11)
- [Windows 10](https://www.microsoft.com/software-download/windows10)
- [Ubuntu](https://ubuntu.com/download/desktop)
- [Debian](https://www.debian.org/download)
- [Fedora](https://fedoraproject.org/workstation/download)
- [Linux Mint](https://linuxmint.com/download.php)

Verify the checksum published by the vendor when one is available.

## 2. Connect the USB drive

Use a drive you can erase. The app lists removable devices with:

- product and vendor name when the platform exposes it
- capacity and available space
- device identifier (for example `/dev/sdb` or `\\.\PhysicalDrive2`)
- partition scheme and filesystem when readable
- connection status (USB bus, removable flag)

Internal disks are filtered out of the selectable list. If a USB drive is missing, see
[Troubleshooting](troubleshooting.md).

## 3. Select the image

Choose **Select ISO** and pick the file. The probe reports:

- filename and size
- ISO 9660 signature and El Torito boot record status
- detected boot layout (UEFI, Legacy BIOS, or both)
- detected partition scheme
- a best-effort image family guess (Windows, Ubuntu, Debian, Fedora, Mint, other)

A file that fails the signature checks is rejected before the target device is touched. Renaming a
`.zip` to `.iso` does not make it bootable.

## 4. Choose partition scheme and boot mode

The default is **Auto**, which follows the layout built into the image. This is the safest option
for raw image writing.

- **GPT** — modern UEFI firmware. The image must ship a GPT/GPT-compatible layout.
- **MBR** — older BIOS/CSM systems. The image must ship an MBR boot layout for this to be valid.
- **Boot mode** — a validation hint: *UEFI*, *Legacy BIOS*, or *Auto*. It does not rewrite the
  image; it lets the app warn you when the image cannot satisfy your selection.

If you force a scheme the image does not contain, the backend refuses the job with an explanation
instead of producing a drive that silently fails to boot. See [MBR vs GPT](mbr-vs-gpt.md).

Version 0.1 writes **raw hybrid images** (the image is written sector-for-sector). A file-copy mode
that creates a fresh filesystem and installs a bootloader is not implemented yet and is clearly
marked as such in the app.

## 5. Review the warning

Before writing you will see:

- the exact device identifier, model, and capacity
- the image filename and size
- the scheme and boot mode that will be used
- confirmation that the drive will be erased

You must type the device identifier (for example `/dev/sdb`) to enable **Create bootable USB**.
This cannot be disabled in Settings. Immediately before opening the device, the backend enumerates
devices again and compares identity, capacity, and removability. If anything changed, the job is
aborted.

## 6. Write and monitor

The progress view shows only values reported by the writer:

| Stage | Meaning |
| --- | --- |
| Validating | Image re-checked and capacity compared |
| Preparing | Confirmation, unmounting, and device revalidation |
| Writing image | Bytes written / total, throughput, elapsed time |
| Flushing | Pending writes synced to the device |
| Verifying data | Written region read back and compared (optional) |
| Finalizing | Handles released, success recorded |
| Completed | Every requested stage finished |

Estimated remaining time appears only after enough samples exist to compute a stable rate. If it
cannot be estimated reliably, the field stays hidden.

You can cancel during writing. The app stops at a chunk boundary, flushes, releases the device, and
reports how many bytes were written. A cancelled drive is incomplete and must be rewritten.

## 7. Verify and boot

Verification re-reads the written region and compares SHA-256 digests of source and target. If the
digests differ, the operation is reported as failed, not successful.

To boot:

1. Safely eject the drive and reconnect it if the firmware requires it.
2. Open the firmware boot menu (often F12, F11, Esc, or F8 during power-on).
3. Choose the USB device. For UEFI images, ensure UEFI boot is enabled; for Legacy images, enable
   CSM/Legacy support if your firmware offers it.

Firmware varies. If the drive does not appear, the scheme/boot-mode pair is the first thing to
check.

## Logs

Every job writes a local log with the stage, device identifier, image path, byte counts, and error
details. Open **Logs** in the sidebar to inspect or clear it. Nothing is uploaded.
