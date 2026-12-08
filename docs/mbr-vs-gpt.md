# MBR vs GPT

Partition scheme and boot mode are related, but they are not the same decision. A drive can have a
GPT partition table and still contain a UEFI bootloader; a legacy BIOS machine usually expects an
MBR layout. Most importantly: **the ISO already contains a boot layout**. Writing it raw preserves
that layout.

## Quick comparison

| | MBR | GPT |
| --- | --- | --- |
| Full name | Master Boot Record | GUID Partition Table |
| Firmware | Legacy BIOS, CSM | UEFI |
| Partition entries | 4 primary (extended partitions work around this) | 128 by default, more with custom layouts |
| Disk size | 2 TiB limit with 32-bit LBA | Far larger; 64-bit LBA |
| Integrity | Single copy of the table | Primary and backup headers with CRC32 |
| Typical use | Older machines, some recovery tools | Modern PCs, macOS, Windows 11 requirements |

Neither scheme is "better" in isolation. The machine's firmware and the image's boot structure
decide what will boot.

## What "Auto" does

When you select an image, the app reads its first sectors:

- a protective MBR entry of type `0xEE` indicates a GPT layout
- an ISO 9660 primary volume descriptor identifies the image as an ISO
- an El Torito boot record indicates BIOS and/or UEFI boot capability

**Auto** uses the detected layout. For raw image writing this is almost always the correct choice,
because the writer does not invent a partition table — it writes the one in the image.

## Hybrid images

Many Linux distribution ISOs are *hybrid*: the same file boots via UEFI and via legacy BIOS. They
contain an MBR with boot code, an El Torito catalog, and an EFI system image. Writing such an image
raw preserves both paths, so the same USB drive can boot on either kind of machine.

Windows installer ISOs are bootable but are not interchangeable in the same way. Their boot files
and firmware expectations differ between releases. The app detects the structures it can see and
warns when your selection conflicts; it does not promise that every Windows ISO accepts both modes.

## When forcing a scheme is refused

If you choose **MBR** for an image with a GPT-only layout, the backend returns an error such as:

```
This image declares a GPT layout. Writing it as MBR would produce an
unbootable drive, so the job was not started.
```

This is intentional. Producing a drive that looks finished but cannot boot is worse than refusing
the job.

## Firmware settings that matter

- **UEFI only** — GPT images with an EFI boot entry. Legacy images will not appear.
- **Legacy/CSM enabled** — needed for MBR BIOS boot. Some firmwares disable UEFI boot when CSM is on.
- **Secure Boot** — an unsigned or unrecognized bootloader may be rejected even when the media is
  correct. Many Linux distributions ship a signed shim; custom images may not.
- **Fast Boot / USB boot** — some firmware hides USB devices unless USB boot is enabled.

## Limits of version 0.1

Version 0.1 validates the scheme against the image and writes the image unchanged. It does not:

- convert a GPT image to MBR
- create a new partition table with a bootloader copied from the image
- install a bootloader into a freshly formatted FAT32/NTFS filesystem

Those are separate features and are not claimed as available. A future file-mode may implement
them, at which point this document will describe its constraints.
