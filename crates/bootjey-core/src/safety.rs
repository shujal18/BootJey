//! Pre-destructive validation.
//!
//! Everything in this module runs before the writer opens a device handle.
//! It is pure logic over plain values, so the rules can be unit-tested on any
//! machine.

use std::path::Path;

use serde::{Deserialize, Serialize};

use crate::device::{self, DeviceInfo};
use crate::error::{CoreError, CoreResult};
use crate::iso::ImageInfo;

/// The user's write request, as it arrives from the UI.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WriteRequest {
    pub device_id: String,
    /// Identity token captured when the device was listed.
    pub device_identity: String,
    pub device_size_bytes: u64,
    pub image_path: String,
    /// The identifier the user typed in the confirmation field.
    pub confirmation: String,
    /// True only when the erase warning checkbox is checked.
    pub acknowledge_erase: bool,
    /// Read the device back and compare SHA-256 digests.
    pub verify: bool,
    /// Requested scheme: "mbr", "gpt", or "auto".
    pub scheme: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct ValidationReport {
    pub device: DeviceInfo,
    pub image: ImageInfo,
    /// Scheme that will actually be used.
    pub effective_scheme: Option<String>,
    /// Human-readable explanation shown in the confirmation dialog.
    pub plan: Vec<String>,
    pub warnings: Vec<String>,
}

/// Checks the platform-specific device identifier shape.
pub fn validate_device_path(id: &str) -> CoreResult<()> {
    let valid = if cfg!(target_os = "linux") {
        is_linux_path(id)
    } else if cfg!(target_os = "macos") {
        is_macos_path(id)
    } else if cfg!(target_os = "windows") {
        is_windows_path(id)
    } else {
        false
    };
    if valid {
        Ok(())
    } else {
        Err(CoreError::InvalidDevicePath(id.to_string()))
    }
}

fn is_linux_path(id: &str) -> bool {
    if let Some(rest) = id.strip_prefix("/dev/sd") {
        return !rest.is_empty() && rest.chars().all(|c| c.is_ascii_lowercase());
    }
    if let Some(rest) = id.strip_prefix("/dev/mmcblk") {
        return !rest.is_empty() && rest.chars().all(|c| c.is_ascii_digit());
    }
    false
}

fn is_macos_path(id: &str) -> bool {
    let Some(rest) = id.strip_prefix("/dev/") else {
        return false;
    };
    let rest = rest.strip_prefix('r').unwrap_or(rest);
    let Some(number) = rest.strip_prefix("disk") else {
        return false;
    };
    !number.is_empty() && number.chars().all(|c| c.is_ascii_digit())
}

fn is_windows_path(id: &str) -> bool {
    // \\.\PhysicalDriveN — digits only after the prefix.
    let Some(rest) = id.strip_prefix(r"\\.\PhysicalDrive") else {
        return false;
    };
    !rest.is_empty() && rest.chars().all(|c| c.is_ascii_digit())
}

/// Confirmation text must match the identifier exactly, ignoring surrounding
/// whitespace. Comparing against a normalized copy avoids accidental matches
/// from a substring.
pub fn check_confirmation(device_id: &str, confirmation: &str) -> CoreResult<()> {
    if confirmation.trim() == device_id {
        Ok(())
    } else {
        Err(CoreError::ConfirmationMismatch)
    }
}

/// The device must be one enumeration would offer: removable and not systemic.
pub fn check_device_eligible(device: &DeviceInfo) -> CoreResult<()> {
    if device.is_system {
        return Err(CoreError::SystemDisk(device.id.clone()));
    }
    if !device.removable {
        return Err(CoreError::NotRemovable(device.id.clone()));
    }
    validate_device_path(&device.id)
}

/// The image must fit with a small alignment margin, and it must not be stored
/// on the device being overwritten.
pub fn check_capacity(device: &DeviceInfo, image: &ImageInfo) -> CoreResult<()> {
    // One megabyte of slack keeps the tail write from overrunning odd sizes.
    let required = image.size_bytes.saturating_add(1024 * 1024);
    if required > device.size_bytes {
        return Err(CoreError::InsufficientCapacity {
            required: image.size_bytes,
            available: device.size_bytes,
        });
    }
    Ok(())
}

/// Verifies the image is not sitting on the target. Uses canonical paths when
/// possible; on Unix, any mountpoint of the device is checked as a prefix.
pub fn check_image_not_on_target(device: &DeviceInfo, image_path: &str) -> CoreResult<()> {
    let image = Path::new(image_path);
    let canonical_image = image.canonicalize().unwrap_or_else(|_| image.to_path_buf());
    for mountpoint in &device.mountpoints {
        if mountpoint == "[swap]" {
            continue;
        }
        let mount = Path::new(mountpoint);
        let canonical_mount = mount.canonicalize().unwrap_or_else(|_| mount.to_path_buf());
        if canonical_image.starts_with(&canonical_mount) {
            return Err(CoreError::ImageOnTarget(image_path.to_string()));
        }
    }
    Ok(())
}

/// Resolves the requested scheme against what the image contains.
///
/// The writer does not rewrite partition tables, so the image decides the
/// effective layout. A forced incompatible choice is refused rather than
/// silently ignored.
pub fn resolve_scheme(requested: &str, image: &ImageInfo) -> CoreResult<Option<String>> {
    let requested = requested.to_lowercase();
    let image_scheme = image.partition_scheme.clone();
    match requested.as_str() {
        "auto" => Ok(image_scheme),
        "mbr" | "gpt" => match image_scheme {
            Some(actual) if actual == requested => Ok(Some(requested)),
            Some(actual) => Err(CoreError::UnsupportedScheme(format!(
                "the image contains a {actual} layout, so it cannot be written as {requested}"
            ))),
            None => Err(CoreError::UnsupportedScheme(format!(
                "the image has no partition table, so it cannot be forced to {requested}; use automatic mode"
            ))),
        },
        other => Err(CoreError::UnsupportedScheme(other.to_string())),
    }
}

/// Full preflight shared by the UI and the writer. Performs no writes.
pub fn validate(request: &WriteRequest) -> CoreResult<ValidationReport> {
    if !request.acknowledge_erase {
        return Err(CoreError::EraseNotAcknowledged);
    }
    validate_device_path(&request.device_id)?;
    check_confirmation(&request.device_id, &request.confirmation)?;

    let path = Path::new(&request.image_path);
    let image = crate::iso::probe_image(path)?;

    // The authoritative device snapshot comes from the fresh enumeration.
    let device = device::revalidate_device(
        &request.device_id,
        &request.device_identity,
        request.device_size_bytes,
    )?;
    check_image_not_on_target(&device, &request.image_path)?;
    check_device_eligible(&device)?;
    check_capacity(&device, &image)?;

    let effective_scheme = resolve_scheme(&request.scheme, &image)?;

    let mut plan = vec![
        format!("Target: {} ({})", device.display_name, device.id),
        format!(
            "Capacity: {} · image: {}",
            device.capacity_label(),
            crate::device::human_bytes(image.size_bytes)
        ),
        format!(
            "Image: {} ({})",
            image.file_name,
            image
                .volume_label
                .as_deref()
                .unwrap_or(image.family.as_str())
        ),
        match effective_scheme.as_deref() {
            Some(scheme) => format!("Partition layout: {}", scheme.to_uppercase()),
            None => "Partition layout: raw image (no partition table in the image)".to_string(),
        },
        if request.verify {
            "After writing: read back and compare SHA-256".to_string()
        } else {
            "After writing: flush only (verification disabled)".to_string()
        },
    ];
    if !device.mountpoints.is_empty() {
        plan.push(format!("Will unmount: {}", device.mountpoints.join(", ")));
    }

    let mut warnings = image.warnings.clone();
    if effective_scheme.is_none() {
        warnings.push(
            "The image has no recognizable MBR/GPT table. Firmware may not boot it directly."
                .into(),
        );
    }
    if !request.verify {
        warnings.push(
            "Verification is off. A successful write will not be read back and checked.".into(),
        );
    }

    Ok(ValidationReport {
        device,
        image,
        effective_scheme,
        plan,
        warnings,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::device::test_device;
    use crate::iso::ImageInfo;

    /// A device identifier that is valid on the platform running the tests.
    /// Path validation is deliberately platform-specific, so tests must not
    /// assume a Linux path when they run on Windows or macOS.
    #[cfg(target_os = "linux")]
    const PLATFORM_DEVICE: &str = "/dev/sdb";
    #[cfg(target_os = "macos")]
    const PLATFORM_DEVICE: &str = "/dev/disk2";
    #[cfg(target_os = "windows")]
    const PLATFORM_DEVICE: &str = r"\\.\PhysicalDrive2";
    #[cfg(not(any(target_os = "linux", target_os = "macos", target_os = "windows")))]
    const PLATFORM_DEVICE: &str = "/dev/sdb";

    fn image(scheme: Option<&str>, size: u64) -> ImageInfo {
        ImageInfo {
            path: "/tmp/test.iso".into(),
            file_name: "test.iso".into(),
            size_bytes: size,
            format: "iso9660".into(),
            is_iso9660: true,
            has_el_torito: true,
            supports_uefi: true,
            supports_legacy: true,
            partition_scheme: scheme.map(str::to_string),
            volume_label: Some("TEST".into()),
            family: "Unknown".into(),
            boot_modes: "both".into(),
            warnings: Vec::new(),
        }
    }

    #[test]
    fn device_paths_are_strictly_validated() {
        // Only the current platform's pattern is accepted by validate_device_path.
        #[cfg(target_os = "linux")]
        {
            assert!(validate_device_path("/dev/sdb").is_ok());
            assert!(validate_device_path("/dev/mmcblk0").is_ok());
            assert!(validate_device_path("/dev/sdb1").is_err());
            assert!(validate_device_path("/dev/../etc/passwd").is_err());
            assert!(validate_device_path("/dev/sdb; rm -rf /").is_err());
        }
        assert!(validate_device_path("").is_err());
        assert!(validate_device_path("sdb").is_err());
    }

    #[test]
    fn confirmation_must_match_exactly() {
        assert!(check_confirmation("/dev/sdb", "/dev/sdb").is_ok());
        assert!(check_confirmation("/dev/sdb", "  /dev/sdb\n").is_ok());
        assert!(check_confirmation("/dev/sdb", "/dev/sd").is_err());
        assert!(check_confirmation("/dev/sdb", "/dev/sdb1").is_err());
        assert!(check_confirmation("/dev/sdb", "").is_err());
    }

    #[test]
    fn system_and_non_removable_devices_are_rejected() {
        let mut device = test_device(PLATFORM_DEVICE);
        assert!(check_device_eligible(&device).is_ok());
        device.is_system = true;
        assert!(matches!(
            check_device_eligible(&device),
            Err(CoreError::SystemDisk(_))
        ));
        let mut device = test_device(PLATFORM_DEVICE);
        device.removable = false;
        assert!(matches!(
            check_device_eligible(&device),
            Err(CoreError::NotRemovable(_))
        ));
    }

    #[test]
    fn capacity_includes_alignment_slack() {
        let device = test_device(PLATFORM_DEVICE);
        assert!(check_capacity(&device, &image(Some("gpt"), 1024)).is_ok());
        assert!(check_capacity(&device, &image(Some("gpt"), device.size_bytes)).is_err());
    }

    #[test]
    fn scheme_must_match_the_image() {
        assert_eq!(
            resolve_scheme("auto", &image(Some("gpt"), 10)).unwrap(),
            Some("gpt".into())
        );
        assert_eq!(
            resolve_scheme("mbr", &image(Some("mbr"), 10)).unwrap(),
            Some("mbr".into())
        );
        assert!(matches!(
            resolve_scheme("mbr", &image(Some("gpt"), 10)),
            Err(CoreError::UnsupportedScheme(_))
        ));
        assert!(matches!(
            resolve_scheme("exfat", &image(Some("gpt"), 10)),
            Err(CoreError::UnsupportedScheme(_))
        ));
        assert_eq!(resolve_scheme("auto", &image(None, 10)).unwrap(), None);
        assert!(matches!(
            resolve_scheme("mbr", &image(None, 10)),
            Err(CoreError::UnsupportedScheme(_))
        ));
    }

    #[test]
    fn image_locations_on_the_target_are_rejected() {
        let mut device = test_device("/dev/sdb");
        device.mountpoints = vec!["/media/user/USB".into()];
        assert!(check_image_not_on_target(&device, "/media/user/USB/linux.iso").is_err());
        assert!(check_image_not_on_target(&device, "/home/user/linux.iso").is_ok());
    }
}
