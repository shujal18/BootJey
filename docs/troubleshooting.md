# Troubleshooting

Start with **Logs** in the desktop app. Every failure records the stage, target identifier, image
path, and the underlying operating-system error.

## The USB drive is not listed

- Reconnect the drive directly to the machine, not through an unpowered hub.
- Confirm the drive appears in your operating system's disk utility. If it does not appear there,
  the app cannot see it either.
- Internal disks are hidden from the target list by design. A USB SSD may report itself as fixed
  media on some bridges; such devices are still filtered unless the platform identifies them as USB.
- On Linux, check `lsblk -o NAME,SIZE,TRAN,RM,MOUNTPOINTS`. `TRAN` should be `usb` for USB drives.
- On macOS, `diskutil list` shows attached disks; look for `external, physical`.
- On Windows, open Disk Management and confirm the disk is online.

## "Permission denied" when writing

Raw block-device access needs elevated privileges.

- **Windows** — right-click the app and choose **Run as administrator**, then accept the UAC prompt.
  Standard accounts without administrator rights cannot write.
- **macOS** — quit and relaunch the app with administrator rights. Version 0.1 has no in-app
  authorization prompt; writing `/dev/rdiskN` is denied otherwise.
- **Linux** — launching the app normally is not enough for raw writes. Version 0.1 requires running
  it with `sudo` or the equivalent PolicyKit grant; the app reports this instead of failing halfway.

The app never runs an arbitrary shell command. See [Security](security.md).

## "Device is busy" or "could not unmount"

A filesystem on the target is still mounted.

1. Close file managers, terminals, and backup tools using the drive.
2. Eject the drive through your OS and reconnect it, or let the app unmount it when prompted.
3. On Linux, `sudo umount /dev/sdX*` (replace `sdX` with the real device) and retry.
4. On Windows, the app attempts to dismount volumes on the target disk before writing.

## "Insufficient capacity"

The image is larger than the drive, or the drive reports a smaller usable size than its label
suggests. Compare the byte counts shown in the app. Some 8 GB drives are slightly smaller than
8,000,000,000 bytes and cannot hold an ISO that barely exceeds that.

## "Invalid ISO" or "no ISO 9660 signature"

- The file is incomplete or corrupted — re-download it and verify the vendor checksum.
- The file is an archive (`.zip`, `.7z`) or a disc image in another format — extract or convert it
  using the vendor's instructions.
- The file is a raw `.img`; select it as an image only if the app labels it as a raw image. Version
  0.1 expects ISO 9660 for `.iso` files.

## "Verification failed"

The bytes read back do not match the source. Causes include a failing drive, a fake-capacity drive,
a USB cable/hub problem, or a write interrupted by the operating system.

1. Re-run the job with verification enabled.
2. Try another USB port and, if possible, another drive.
3. Check the drive's health with the vendor tool or `smartctl` (SATA/NVMe bridges only).
4. If it fails again, do not use the drive for installation media.

## The drive is not bootable even though writing succeeded

Writing success means the bytes match the image; it does not guarantee that the firmware accepts
them.

- Check the boot mode: UEFI firmware will not boot a BIOS-only image, and vice versa. See
  [MBR vs GPT](mbr-vs-gpt.md).
- Disable Secure Boot temporarily to test an unsigned bootloader. Re-enable it afterwards.
- Use the firmware's one-time boot menu instead of changing the permanent boot order.
- Some firmware requires the drive to be connected during power-on, not hot-plugged afterwards.
- Re-create the drive if the image was downloaded incorrectly; check the vendor's hash.

## App window is blank on Linux

This usually means WebKitGTK runtime libraries are missing. Install your distribution's
`webkit2gtk-4.1` package (name varies) and relaunch. Running from a terminal shows the loader error.

## macOS says the app is damaged or cannot be opened

An unsigned or unnotarized build is quarantined. For a build you compiled yourself, remove the
quarantine attribute:

```bash
xattr -dr com.apple.quarantine "/Applications/Universal USB Boot Creator.app"
```

Only do this for builds you trust. Published releases should be signed and notarized; check the
release notes.

## Windows Defender or SmartScreen blocks the installer

Unsigned installers frequently trigger reputation warnings. Verify the published hash first. If you
built the app yourself, the warning is expected for a new unsigned binary.

## How to report a bug

Open an issue with:

- operating system and version
- app version and whether it was installed or run from source
- USB drive model and capacity
- image filename and size (not the image itself)
- the relevant log excerpt, with any personal paths removed

Do not attach copyrighted operating-system images.
