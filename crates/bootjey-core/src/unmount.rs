//! Platform-specific unmounting of the target's partitions.

use crate::device::DeviceInfo;
use crate::error::CoreResult;

pub fn unmount_target(device: &DeviceInfo) -> CoreResult<()> {
    #[cfg(target_os = "linux")]
    {
        linux::unmount(device)
    }
    #[cfg(target_os = "macos")]
    {
        macos::unmount(device)
    }
    #[cfg(target_os = "windows")]
    {
        windows::unmount(device)
    }
    #[cfg(not(any(target_os = "linux", target_os = "macos", target_os = "windows")))]
    {
        let _ = device;
        Err(crate::error::CoreError::UnsupportedPlatform(
            "unmounting is not implemented for this operating system".into(),
        ))
    }
}

#[cfg(target_os = "linux")]
mod linux {
    use std::ffi::CString;

    use crate::device::DeviceInfo;
    use crate::error::{CoreError, CoreResult};

    pub fn unmount(device: &DeviceInfo) -> CoreResult<()> {
        for mountpoint in &device.mountpoints {
            if mountpoint == "[swap]" {
                return Err(CoreError::DeviceBusy(format!(
                    "{} contains active swap; run swapoff first",
                    device.id
                )));
            }
            let Ok(path) = CString::new(mountpoint.as_bytes()) else {
                continue;
            };
            // SAFETY: `path` is a valid NUL-terminated string for the duration
            // of the call. umount2 does not retain the pointer.
            let result = unsafe { libc::umount2(path.as_ptr(), 0) };
            if result == 0 {
                continue;
            }
            let error = std::io::Error::last_os_error();
            match error.raw_os_error() {
                Some(libc::EINVAL) | Some(libc::ENOENT) => continue,
                Some(libc::EPERM) => {
                    return Err(CoreError::PermissionDenied(format!(
                        "unmounting {mountpoint} requires root privileges"
                    )))
                }
                Some(libc::EBUSY) => {
                    return Err(CoreError::DeviceBusy(format!(
                        "{mountpoint} is still in use"
                    )))
                }
                _ => return Err(CoreError::io(format!("unmounting {mountpoint}"), error)),
            }
        }
        Ok(())
    }
}

#[cfg(target_os = "macos")]
mod macos {
    use std::process::Command;

    use crate::device::DeviceInfo;
    use crate::error::{CoreError, CoreResult};

    pub fn unmount(device: &DeviceInfo) -> CoreResult<()> {
        if device.mountpoints.is_empty() {
            return Ok(());
        }
        let identifier = device.id.trim_start_matches("/dev/");
        let target = format!("/dev/{identifier}");
        let output = Command::new("/usr/sbin/diskutil")
            .args(["unmountDisk", &target])
            .output()
            .map_err(|error| CoreError::io("starting diskutil unmountDisk", error))?;
        if output.status.success() {
            return Ok(());
        }
        let message = String::from_utf8_lossy(&output.stderr).trim().to_string();
        if message.to_lowercase().contains("permission") {
            return Err(CoreError::PermissionDenied(message));
        }
        Err(CoreError::DeviceBusy(message))
    }
}

#[cfg(target_os = "windows")]
mod windows {
    use std::process::Command;

    use crate::device::DeviceInfo;
    use crate::error::{CoreError, CoreResult};

    pub fn unmount(device: &DeviceInfo) -> CoreResult<()> {
        let mut script = String::from("$ErrorActionPreference = 'Stop'; ");
        let mut any = false;
        for mountpoint in &device.mountpoints {
            // Only single drive letters are accepted; anything else is skipped.
            if let Some(letter) = mountpoint.chars().next() {
                if letter.is_ascii_alphabetic() && (mountpoint.len() == 3 || mountpoint.len() == 2)
                {
                    script.push_str(&format!(
                        "Dismount-Volume -DriveLetter '{}' -ErrorAction Stop; ",
                        letter
                    ));
                    any = true;
                }
            }
        }
        if !any {
            return Ok(());
        }

        let output = Command::new("powershell.exe")
            .args(["-NoProfile", "-NonInteractive", "-Command", &script])
            .output()
            .map_err(|error| CoreError::io("starting PowerShell to dismount volumes", error))?;
        if output.status.success() {
            return Ok(());
        }
        let message = String::from_utf8_lossy(&output.stderr).trim().to_string();
        if message.to_lowercase().contains("access is denied") {
            return Err(CoreError::PermissionDenied(message));
        }
        Err(CoreError::DeviceBusy(message))
    }
}
