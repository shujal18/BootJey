use std::collections::{BTreeMap, BTreeSet};
use std::fs;
use std::path::Path;

use crate::device::DeviceInfo;
use crate::error::{CoreError, CoreResult};

struct MountEntry {
    source: String,
    mountpoint: String,
    fstype: String,
}

pub fn list() -> CoreResult<Vec<DeviceInfo>> {
    let mounts = read_mounts();
    let system_disks = system_disks(&mounts);
    let mut devices = Vec::new();

    let entries =
        fs::read_dir("/sys/block").map_err(|error| CoreError::io("reading /sys/block", error))?;

    for entry in entries.flatten() {
        let name = entry.file_name().to_string_lossy().to_string();
        if !is_whole_disk(&name) {
            continue;
        }

        let base = format!("/sys/block/{name}");
        let removable = read_u64(&format!("{base}/removable")).unwrap_or(0) == 1;
        let bus = bus_of(&base);
        let is_usb = bus == "usb";

        // Only USB media and removable SD/MMC cards are offered. Internal SATA
        // and NVMe disks never reach the target list.
        if !is_usb && !(removable && name.starts_with("sd")) && bus != "mmc" {
            continue;
        }

        let sectors = match read_u64(&format!("{base}/size")) {
            Some(value) if value > 0 => value,
            _ => continue,
        };
        let size_bytes = sectors.saturating_mul(512);

        let dev = fs::read_to_string(format!("{base}/dev"))
            .map(|value| value.trim().to_string())
            .unwrap_or_default();
        let props = udev_props(&dev);

        let vendor = attribute(&base, "device/vendor");
        let model = attribute(&base, "device/model");
        let serial = attribute(&base, "device/serial");

        let mut filesystems = BTreeSet::new();
        if let Some(fs_type) = props.get("ID_FS_TYPE") {
            filesystems.insert(fs_type.clone());
        }
        for (partition, part_dev) in partitions(&base, &name) {
            let part_props = udev_props(&part_dev);
            if let Some(fs_type) = part_props.get("ID_FS_TYPE") {
                filesystems.insert(fs_type.clone());
            }
            let _ = partition;
        }

        let mountpoints = mounts
            .iter()
            .filter(|mount| source_matches(&mount.source, &name))
            .map(|mount| mount.mountpoint.clone())
            .collect::<Vec<_>>();

        let scheme = props
            .get("ID_PART_TABLE_TYPE")
            .map(|value| match value.as_str() {
                "dos" => "mbr".to_string(),
                other => other.to_lowercase(),
            });

        let is_system = system_disks.contains(&name)
            || mountpoints.iter().any(|mount| is_system_mountpoint(mount));

        let display_name = match (&vendor, &model) {
            (Some(vendor), Some(model)) => format!("{vendor} {model}"),
            (None, Some(model)) => model.clone(),
            (Some(vendor), None) => vendor.clone(),
            _ => format!("USB drive {name}"),
        };

        let identity = identity_token(&vendor, &model, &serial, size_bytes);
        let connection = match bus.as_str() {
            "usb" => "USB".to_string(),
            "mmc" => "SD/MMC".to_string(),
            _ if removable => "Removable".to_string(),
            _ => bus.clone(),
        };

        devices.push(DeviceInfo {
            id: format!("/dev/{name}"),
            path: format!("/dev/{name}"),
            display_name,
            vendor,
            model,
            serial,
            size_bytes,
            removable: removable || is_usb || bus == "mmc",
            is_system,
            bus,
            connection,
            partition_scheme: scheme,
            filesystems: filesystems.into_iter().collect(),
            mountpoints,
            identity,
        });
    }

    devices.sort_by(|a, b| a.id.cmp(&b.id));
    Ok(devices)
}

fn is_whole_disk(name: &str) -> bool {
    if let Some(rest) = name.strip_prefix("sd") {
        return !rest.is_empty() && rest.chars().all(|character| character.is_ascii_lowercase());
    }
    if let Some(rest) = name.strip_prefix("mmcblk") {
        return !rest.is_empty() && rest.chars().all(|character| character.is_ascii_digit());
    }
    false
}

fn read_u64(path: &str) -> Option<u64> {
    fs::read_to_string(path).ok()?.trim().parse().ok()
}

fn attribute(base: &str, relative: &str) -> Option<String> {
    let value = fs::read_to_string(format!("{base}/{relative}")).ok()?;
    let trimmed = value.trim();
    if trimmed.is_empty() {
        None
    } else {
        Some(trimmed.to_string())
    }
}

fn bus_of(base: &str) -> String {
    let link = format!("{base}/device/subsystem");
    if let Ok(target) = fs::read_link(&link) {
        if let Some(name) = target.file_name() {
            return name.to_string_lossy().to_lowercase();
        }
    }
    if let Ok(target) = fs::canonicalize(format!("{base}/device")) {
        let text = target.to_string_lossy();
        if text.contains("/usb") {
            return "usb".to_string();
        }
        if text.contains("/mmc") {
            return "mmc".to_string();
        }
    }
    "block".to_string()
}

fn identity_token(
    vendor: &Option<String>,
    model: &Option<String>,
    serial: &Option<String>,
    size_bytes: u64,
) -> String {
    format!(
        "{}|{}|{}|{}",
        vendor.as_deref().unwrap_or(""),
        model.as_deref().unwrap_or(""),
        serial.as_deref().unwrap_or(""),
        size_bytes
    )
}

/// Returns (partition name, major:minor) pairs belonging to a whole disk.
fn partitions(base: &str, disk: &str) -> Vec<(String, String)> {
    let mut result = Vec::new();
    let Ok(entries) = fs::read_dir(base) else {
        return result;
    };
    for entry in entries.flatten() {
        let name = entry.file_name().to_string_lossy().to_string();
        if name == disk || !name.starts_with(disk) {
            continue;
        }
        // Whole disks end at the letters; partitions continue with a digit or pN.
        let rest = &name[disk.len()..];
        let is_partition = rest.chars().next().is_some_and(|c| c.is_ascii_digit())
            || (rest.starts_with('p') && rest[1..].chars().all(|c| c.is_ascii_digit()));
        if !is_partition {
            continue;
        }
        if let Ok(dev) = fs::read_to_string(format!("{base}/{name}/dev")) {
            result.push((name, dev.trim().to_string()));
        }
    }
    result
}

fn udev_props(major_minor: &str) -> BTreeMap<String, String> {
    let mut props = BTreeMap::new();
    if major_minor.is_empty() {
        return props;
    }
    let path = format!("/run/udev/data/b{major_minor}");
    let Ok(contents) = fs::read_to_string(path) else {
        return props;
    };
    for line in contents.lines() {
        if let Some(rest) = line.strip_prefix("E:") {
            if let Some((key, value)) = rest.split_once('=') {
                props.insert(key.to_string(), value.to_string());
            }
        }
    }
    props
}

fn read_mounts() -> Vec<MountEntry> {
    let mut mounts = Vec::new();
    if let Ok(contents) = fs::read_to_string("/proc/mounts") {
        for line in contents.lines() {
            let mut fields = line.split_whitespace();
            let (Some(source), Some(mountpoint), Some(fstype)) =
                (fields.next(), fields.next(), fields.next())
            else {
                continue;
            };
            mounts.push(MountEntry {
                source: unescape(source),
                mountpoint: unescape(mountpoint),
                fstype: fstype.to_string(),
            });
        }
    }
    if let Ok(contents) = fs::read_to_string("/proc/swaps") {
        for line in contents.lines().skip(1) {
            if let Some(source) = line.split_whitespace().next() {
                mounts.push(MountEntry {
                    source: unescape(source),
                    mountpoint: "[swap]".to_string(),
                    fstype: "swap".to_string(),
                });
            }
        }
    }
    // Drop bind/overlay entries that do not start with /dev; they cannot be
    // mapped back to a block device.
    mounts.retain(|mount| mount.source.starts_with("/dev/"));
    mounts
}

fn unescape(value: &str) -> String {
    value
        .replace("\\040", " ")
        .replace("\\011", "\t")
        .replace("\\012", "\n")
        .replace("\\134", "\\")
}

fn system_disks(mounts: &[MountEntry]) -> BTreeSet<String> {
    let mut disks = BTreeSet::new();
    for mount in mounts {
        if is_system_mountpoint(&mount.mountpoint) || mount.fstype == "swap" {
            if let Some(disk) = disk_from_source(&mount.source) {
                disks.insert(disk);
            }
        }
    }
    disks
}

fn is_system_mountpoint(mountpoint: &str) -> bool {
    matches!(
        mountpoint,
        "/" | "/boot" | "/boot/efi" | "/usr" | "/var" | "/etc" | "/opt" | "/root"
    )
}

fn disk_from_source(source: &str) -> Option<String> {
    let name = source.strip_prefix("/dev/")?;
    if name.contains('/') {
        // /dev/mapper/... and /dev/disk/by-* cannot be resolved without libudev.
        return None;
    }
    if let Some(rest) = name.strip_prefix("nvme") {
        if let Some((disk, _)) = rest.rsplit_once('p') {
            return Some(format!("nvme{disk}"));
        }
        return Some(name.to_string());
    }
    if let Some(rest) = name.strip_prefix("mmcblk") {
        if let Some(position) = rest.find('p') {
            return Some(format!("mmcblk{}", &rest[..position]));
        }
        return Some(name.to_string());
    }
    let trimmed = name.trim_end_matches(|character: char| character.is_ascii_digit());
    if trimmed.is_empty() {
        None
    } else {
        Some(trimmed.to_string())
    }
}

fn source_matches(source: &str, disk: &str) -> bool {
    let Some(name) = source.strip_prefix("/dev/") else {
        return false;
    };
    if name == disk {
        return true;
    }
    let Some(rest) = name.strip_prefix(disk) else {
        return false;
    };
    rest.starts_with(|character: char| character.is_ascii_digit())
        || (rest.starts_with('p')
            && rest[1..]
                .chars()
                .all(|character| character.is_ascii_digit()))
}

/// Reads a device's identity from sysfs without requiring root. Used by the
/// writer only as a best-effort cross-check; the authoritative identity comes
/// from enumeration.
#[allow(dead_code)]
pub fn device_present(path: &str) -> bool {
    let Some(name) = path.strip_prefix("/dev/") else {
        return false;
    };
    Path::new(&format!("/sys/block/{name}")).exists()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn whole_disk_detection_excludes_partitions() {
        assert!(is_whole_disk("sda"));
        assert!(is_whole_disk("sdab"));
        assert!(is_whole_disk("mmcblk0"));
        assert!(!is_whole_disk("sda1"));
        assert!(!is_whole_disk("mmcblk0p1"));
        assert!(!is_whole_disk("nvme0n1"));
        assert!(!is_whole_disk("loop0"));
    }

    #[test]
    fn source_matching_handles_prefix_collisions() {
        assert!(source_matches("/dev/sda", "sda"));
        assert!(source_matches("/dev/sda2", "sda"));
        assert!(source_matches("/dev/mmcblk0p1", "mmcblk0"));
        assert!(!source_matches("/dev/sdab1", "sda"));
        assert!(!source_matches("/dev/sdb1", "sda"));
    }

    #[test]
    fn system_mountpoints_are_recognised() {
        assert!(is_system_mountpoint("/"));
        assert!(is_system_mountpoint("/boot/efi"));
        assert!(!is_system_mountpoint("/media/user/USB"));
    }

    #[test]
    fn disk_names_are_recovered_from_sources() {
        assert_eq!(disk_from_source("/dev/sda2").as_deref(), Some("sda"));
        assert_eq!(
            disk_from_source("/dev/nvme0n1p3").as_deref(),
            Some("nvme0n1")
        );
        assert_eq!(
            disk_from_source("/dev/mmcblk0p1").as_deref(),
            Some("mmcblk0")
        );
    }

    #[test]
    fn enumeration_runs_without_privileges() {
        // This is a live check: on CI there may be no removable media, which is
        // fine. The call must not fail just because the user is unprivileged.
        let devices = list().expect("enumeration should succeed");
        assert!(devices.iter().all(|device| !device.id.is_empty()));
    }
}
