use std::collections::BTreeSet;
use std::path::Path;
use std::process::Command;

use plist::Value;

use crate::device::DeviceInfo;
use crate::error::{CoreError, CoreResult};

fn diskutil(args: &[&str]) -> CoreResult<Value> {
    let output = Command::new("/usr/sbin/diskutil")
        .args(args)
        .output()
        .map_err(|error| CoreError::io("starting diskutil", error))?;
    if !output.status.success() {
        return Err(CoreError::Message(format!(
            "diskutil {} failed: {}",
            args.join(" "),
            String::from_utf8_lossy(&output.stderr).trim()
        )));
    }
    let reader = std::io::Cursor::new(output.stdout);
    Value::from_reader(reader)
        .map_err(|error| CoreError::Message(format!("could not parse diskutil output: {error}")))
}

fn string_at<'a>(dict: &'a plist::Dictionary, key: &str) -> Option<&'a str> {
    dict.get(key).and_then(Value::as_string)
}

fn bool_at(dict: &plist::Dictionary, key: &str) -> Option<bool> {
    dict.get(key).and_then(Value::as_boolean)
}

fn u64_at(dict: &plist::Dictionary, key: &str) -> Option<u64> {
    dict.get(key)
        .and_then(Value::as_unsigned_integer)
        .or_else(|| {
            dict.get(key)
                .and_then(Value::as_signed_integer)
                .map(|v| v as u64)
        })
}

fn scheme_from_content(content: Option<&str>) -> Option<String> {
    let content = content?.to_lowercase();
    if content.contains("guid_partition_scheme") {
        Some("gpt".into())
    } else if content.contains("fdisk_partition_scheme") {
        Some("mbr".into())
    } else {
        None
    }
}

fn info_for(identifier: &str) -> CoreResult<plist::Dictionary> {
    let value = diskutil(&["info", "-plist", &format!("/dev/{identifier}")])?;
    value
        .into_dictionary()
        .ok_or_else(|| CoreError::Message(format!("unexpected diskutil info for {identifier}")))
}

pub fn list() -> CoreResult<Vec<DeviceInfo>> {
    let root = diskutil(&["list", "-plist"])?;
    let Some(root) = root.into_dictionary() else {
        return Err(CoreError::Message("unexpected diskutil list output".into()));
    };
    let Some(disks) = root.get("AllDisksAndPartitions").and_then(Value::as_array) else {
        return Ok(Vec::new());
    };

    let system_mounts: BTreeSet<&str> = ["/", "/System/Volumes/Data"].into_iter().collect();
    let mut devices = Vec::new();

    for entry in disks {
        let Some(disk) = entry.as_dictionary() else {
            continue;
        };
        let Some(identifier) = string_at(disk, "DeviceIdentifier") else {
            continue;
        };

        let info = info_for(identifier)?;
        let internal = bool_at(&info, "Internal").unwrap_or(false);
        let removable_media = bool_at(&info, "RemovableMedia").unwrap_or(false);
        let physical = string_at(&info, "VirtualOrPhysical")
            .map(|value| value.eq_ignore_ascii_case("Physical"))
            .unwrap_or(true);
        let bus = string_at(&info, "BusProtocol").unwrap_or("").to_string();

        // Only physical, non-internal media. A USB SSD reports Internal=false
        // on macOS even when it is a fixed disk, which is the behaviour we want.
        if internal || !physical {
            continue;
        }
        if !(removable_media || bus.to_lowercase().contains("usb")) {
            continue;
        }

        let size_bytes = u64_at(&info, "TotalSize")
            .or_else(|| u64_at(disk, "Size"))
            .unwrap_or(0);
        if size_bytes == 0 {
            continue;
        }

        let mut mountpoints = Vec::new();
        if let Some(mountpoint) = string_at(&info, "MountPoint") {
            mountpoints.push(mountpoint.to_string());
        }
        let mut filesystems = BTreeSet::new();
        if let Some(partitions) = disk.get("Partitions").and_then(Value::as_array) {
            for partition in partitions {
                let Some(partition) = partition.as_dictionary() else {
                    continue;
                };
                if let Some(mountpoint) = string_at(partition, "MountPoint") {
                    mountpoints.push(mountpoint.to_string());
                }
                if let Some(content) = string_at(partition, "Content") {
                    filesystems.insert(content.to_lowercase());
                }
            }
        }

        let is_system = mountpoints
            .iter()
            .any(|mount| system_mounts.contains(mount.as_str()));
        let display_name = string_at(&info, "MediaName")
            .or_else(|| string_at(&info, "VolumeName"))
            .unwrap_or("External USB drive")
            .to_string();
        let uuid = string_at(&info, "DiskUUID")
            .or_else(|| string_at(&info, "MediaUUID"))
            .map(str::to_string);

        let identity = format!(
            "{}|{}|{}",
            display_name,
            uuid.as_deref().unwrap_or(""),
            size_bytes
        );

        devices.push(DeviceInfo {
            id: format!("/dev/{identifier}"),
            // Raw character device: substantially faster and the correct target
            // for raw image writes on macOS.
            path: format!("/dev/r{identifier}"),
            display_name: display_name.clone(),
            vendor: None,
            model: Some(display_name),
            serial: uuid,
            size_bytes,
            removable: true,
            is_system,
            bus: if bus.is_empty() {
                "usb".into()
            } else {
                bus.clone()
            },
            connection: if bus.to_lowercase().contains("usb") {
                "USB".into()
            } else {
                "External".into()
            },
            partition_scheme: scheme_from_content(string_at(&info, "Content")),
            filesystems: filesystems.into_iter().collect(),
            mountpoints,
            identity,
        });
    }

    devices.sort_by(|a, b| a.id.cmp(&b.id));
    Ok(devices)
}

/// Confirms that the disk is still attached.
#[allow(dead_code)]
pub fn device_present(id: &str) -> bool {
    let identifier = id.trim_start_matches("/dev/");
    !identifier.is_empty() && Path::new("/dev").join(identifier).exists()
}
