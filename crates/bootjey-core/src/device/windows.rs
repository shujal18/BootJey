use std::collections::BTreeSet;
use std::process::Command;

use serde_json::Value;

use crate::device::DeviceInfo;
use crate::error::{CoreError, CoreResult};

const ENUMERATE_SCRIPT: &str = r#"
$ErrorActionPreference = 'SilentlyContinue'
$result = @()
foreach ($d in (Get-Disk | Where-Object { $_.BusType -eq 'USB' })) {
  $parts = @()
  foreach ($p in (Get-Partition -DiskNumber $d.Number)) {
    $vol = $null
    if ($p.DriveLetter) { $vol = Get-Volume -DriveLetter $p.DriveLetter }
    $parts += [pscustomobject]@{
      DriveLetter = $(if ($p.DriveLetter) { [string]$p.DriveLetter } else { $null })
      FileSystem  = $(if ($vol) { [string]$vol.FileSystem } else { $null })
      MountPoint  = $(if ($p.DriveLetter) { "$($p.DriveLetter):\" } else { $null })
    }
  }
  $result += [pscustomobject]@{
    Number   = [int]$d.Number
    Name     = [string]$d.FriendlyName
    Serial   = [string]$d.SerialNumber
    Bus      = [string]$d.BusType
    Size     = [uint64]$d.Size
    Scheme   = [string]$d.PartitionStyle
    IsSystem = [bool]$d.IsSystem
    IsBoot   = [bool]$d.IsBoot
    Parts    = @($parts)
  }
}
ConvertTo-Json -InputObject @($result) -Depth 5 -Compress
"#;

fn powershell(script: &str) -> CoreResult<String> {
    let output = Command::new("powershell.exe")
        .args(["-NoProfile", "-NonInteractive", "-Command", script])
        .output()
        .map_err(|error| CoreError::io("starting PowerShell", error))?;
    if !output.status.success() {
        return Err(CoreError::Message(format!(
            "Windows disk query failed: {}",
            String::from_utf8_lossy(&output.stderr).trim()
        )));
    }
    Ok(String::from_utf8_lossy(&output.stdout).trim().to_string())
}

pub fn list() -> CoreResult<Vec<DeviceInfo>> {
    let raw = powershell(ENUMERATE_SCRIPT)?;
    if raw.is_empty() || raw == "null" {
        return Ok(Vec::new());
    }
    let parsed: Value = serde_json::from_str(&raw)
        .map_err(|error| CoreError::Message(format!("could not parse disk list: {error}")))?;
    let entries = match parsed {
        Value::Array(items) => items,
        other => vec![other],
    };

    let system_drive = std::env::var("SystemDrive")
        .unwrap_or_default()
        .to_lowercase();
    let mut devices = Vec::new();

    for entry in entries {
        let Some(object) = entry.as_object() else {
            continue;
        };
        let Some(number) = object.get("Number").and_then(Value::as_u64) else {
            continue;
        };
        let size_bytes = object.get("Size").and_then(Value::as_u64).unwrap_or(0);
        if size_bytes == 0 {
            continue;
        }

        let mut mountpoints = Vec::new();
        let mut filesystems = BTreeSet::new();
        let mut is_system = object
            .get("IsSystem")
            .and_then(Value::as_bool)
            .unwrap_or(false)
            || object
                .get("IsBoot")
                .and_then(Value::as_bool)
                .unwrap_or(false);
        if let Some(parts) = object.get("Parts").and_then(Value::as_array) {
            for part in parts {
                let Some(part) = part.as_object() else {
                    continue;
                };
                if let Some(mountpoint) = part.get("MountPoint").and_then(Value::as_str) {
                    mountpoints.push(mountpoint.to_string());
                }
                if let Some(fs) = part.get("FileSystem").and_then(Value::as_str) {
                    if !fs.is_empty() {
                        filesystems.insert(fs.to_lowercase());
                    }
                }
                if let Some(letter) = part.get("DriveLetter").and_then(Value::as_str) {
                    if !system_drive.is_empty()
                        && format!("{}:", letter.to_lowercase()) == system_drive
                    {
                        is_system = true;
                    }
                }
            }
        }

        if is_system {
            // Never expose the boot disk as a candidate target.
            continue;
        }

        let name = object
            .get("Name")
            .and_then(Value::as_str)
            .filter(|value| !value.is_empty())
            .unwrap_or("USB drive")
            .to_string();
        let serial = object
            .get("Serial")
            .and_then(Value::as_str)
            .filter(|value| !value.is_empty())
            .map(str::to_string);
        let scheme = object
            .get("Scheme")
            .and_then(Value::as_str)
            .map(str::to_lowercase)
            .filter(|value| value == "gpt" || value == "mbr");

        let identity = format!(
            "{}|{}|{}",
            name,
            serial.as_deref().unwrap_or(""),
            size_bytes
        );
        let path = format!("\\\\.\\PhysicalDrive{number}");

        devices.push(DeviceInfo {
            id: path.clone(),
            path,
            display_name: name.clone(),
            vendor: None,
            model: Some(name),
            serial,
            size_bytes,
            removable: true,
            is_system: false,
            bus: "usb".into(),
            connection: "USB".into(),
            partition_scheme: scheme,
            filesystems: filesystems.into_iter().collect(),
            mountpoints,
            identity,
        });
    }

    Ok(devices)
}

/// Confirms the physical drive still exists by asking the storage stack.
#[allow(dead_code)]
pub fn device_present(id: &str) -> bool {
    let Some(number) = id.rsplit("PhysicalDrive").next() else {
        return false;
    };
    let script = format!(
        "if (Get-Disk -Number {number} -ErrorAction SilentlyContinue) {{ 'present' }} else {{ 'missing' }}"
    );
    // `number` comes from a path that was validated as digits before this call.
    if !number.chars().all(|character| character.is_ascii_digit()) {
        return false;
    }
    powershell(&script)
        .map(|output| output.trim() == "present")
        .unwrap_or(false)
}

pub fn is_elevated() -> bool {
    let script = r#"$id=[Security.Principal.WindowsIdentity]::GetCurrent(); (New-Object Security.Principal.WindowsPrincipal($id)).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)"#;
    powershell(script)
        .map(|output| output.trim().eq_ignore_ascii_case("true"))
        .unwrap_or(false)
}
