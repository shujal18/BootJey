//! Removable-device enumeration.
//!
//! Each platform module reads the operating system's own view of the disks.
//! The rule is simple: only devices the platform marks as removable/USB, and
//! never the disk that backs the running system, are returned as candidates.

use serde::{Deserialize, Serialize};

use crate::error::CoreResult;

#[cfg(target_os = "linux")]
mod linux;
#[cfg(target_os = "macos")]
mod macos;
#[cfg(target_os = "windows")]
mod windows;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct DeviceInfo {
    /// Path-like identifier used by the writer (e.g. `/dev/sdb`).
    pub id: String,
    /// Raw device path to open for writing (e.g. `/dev/rdisk2`).
    pub path: String,
    pub display_name: String,
    pub vendor: Option<String>,
    pub model: Option<String>,
    pub serial: Option<String>,
    pub size_bytes: u64,
    pub removable: bool,
    pub is_system: bool,
    pub bus: String,
    pub connection: String,
    /// "gpt", "mbr", or unknown.
    pub partition_scheme: Option<String>,
    pub filesystems: Vec<String>,
    pub mountpoints: Vec<String>,
    /// Stable identity used to detect drive swaps before a write.
    pub identity: String,
}

impl DeviceInfo {
    /// Human-readable capacity, e.g. "28.7 GB".
    pub fn capacity_label(&self) -> String {
        human_bytes(self.size_bytes)
    }
}

pub fn human_bytes(bytes: u64) -> String {
    const UNITS: [&str; 5] = ["B", "KB", "MB", "GB", "TB"];
    if bytes == 0 {
        return "0 B".to_string();
    }
    let mut value = bytes as f64;
    let mut unit = 0;
    while value >= 1024.0 && unit < UNITS.len() - 1 {
        value /= 1024.0;
        unit += 1;
    }
    if unit == 0 {
        format!("{} {}", bytes, UNITS[unit])
    } else {
        format!("{value:.1} {}", UNITS[unit])
    }
}

/// Enumerates candidate target devices. Never returns the system disk.
pub fn list_devices() -> CoreResult<Vec<DeviceInfo>> {
    #[cfg(target_os = "linux")]
    {
        linux::list()
    }
    #[cfg(target_os = "macos")]
    {
        macos::list()
    }
    #[cfg(target_os = "windows")]
    {
        windows::list()
    }
    #[cfg(not(any(target_os = "linux", target_os = "macos", target_os = "windows")))]
    {
        Err(crate::error::CoreError::UnsupportedPlatform(
            "device enumeration is not implemented for this operating system".into(),
        ))
    }
}

/// Re-enumerates devices and verifies the target still matches what the user
/// confirmed. Called immediately before a destructive operation.
pub fn revalidate_device(
    expected_id: &str,
    expected_identity: &str,
    expected_size: u64,
) -> CoreResult<DeviceInfo> {
    let devices = list_devices()?;
    let device = devices
        .into_iter()
        .find(|device| device.id == expected_id)
        .ok_or_else(|| crate::error::CoreError::DeviceNotFound(expected_id.to_string()))?;

    if device.is_system || !device.removable {
        return Err(crate::error::CoreError::SystemDisk(device.id));
    }
    if device.identity != expected_identity {
        return Err(crate::error::CoreError::DeviceChanged {
            expected: expected_size,
            actual: device.size_bytes,
        });
    }
    if device.size_bytes != expected_size {
        return Err(crate::error::CoreError::DeviceChanged {
            expected: expected_size,
            actual: device.size_bytes,
        });
    }
    Ok(device)
}

/// True when the current process has the privileges needed for raw writes.
pub fn is_elevated() -> bool {
    #[cfg(unix)]
    {
        // SAFETY: geteuid has no preconditions and only reads process state.
        unsafe { libc::geteuid() == 0 }
    }
    #[cfg(target_os = "windows")]
    {
        windows::is_elevated()
    }
    #[cfg(not(any(unix, target_os = "windows")))]
    {
        false
    }
}

#[cfg(test)]
pub(crate) fn test_device(id: &str) -> DeviceInfo {
    DeviceInfo {
        id: id.to_string(),
        path: id.to_string(),
        display_name: "Test USB Drive".into(),
        vendor: Some("TestVendor".into()),
        model: Some("TestModel".into()),
        serial: Some("SN123".into()),
        size_bytes: 8 * 1024 * 1024 * 1024,
        removable: true,
        is_system: false,
        bus: "usb".into(),
        connection: "USB".into(),
        partition_scheme: Some("gpt".into()),
        filesystems: vec!["vfat".into()],
        mountpoints: vec!["/media/user/TEST".into()],
        identity: "TestVendor:TestModel:SN123:8589934592".into(),
    }
}
