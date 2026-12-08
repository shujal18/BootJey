//! Read-only probing of ISO images.
//!
//! Nothing here writes to the image. The probe inspects the ISO 9660 primary
//! volume descriptor, the El Torito boot catalog, and the MBR/GPT headers so
//! the UI can explain what the image actually contains.

use std::fs::{self, File};
use std::io::{Read, Seek, SeekFrom};
use std::path::Path;

use serde::{Deserialize, Serialize};

use crate::error::{CoreError, CoreResult};

pub const SECTOR: u64 = 2048;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct ImageInfo {
    pub path: String,
    pub file_name: String,
    pub size_bytes: u64,
    /// "iso9660" or "raw".
    pub format: String,
    pub is_iso9660: bool,
    pub has_el_torito: bool,
    pub supports_uefi: bool,
    pub supports_legacy: bool,
    /// "gpt", "mbr", or None when no partition table is present.
    pub partition_scheme: Option<String>,
    pub volume_label: Option<String>,
    /// Best-effort family: "Windows", "Ubuntu", "Debian", ...
    pub family: String,
    /// "uefi", "legacy", "both", or "unknown".
    pub boot_modes: String,
    pub warnings: Vec<String>,
}

pub fn probe_image(path: &Path) -> CoreResult<ImageInfo> {
    let metadata =
        fs::metadata(path).map_err(|_| CoreError::ImageNotFound(path.display().to_string()))?;
    if !metadata.is_file() {
        return Err(CoreError::ImageNotFound(path.display().to_string()));
    }
    let size_bytes = metadata.len();
    if size_bytes < 512 {
        return Err(CoreError::InvalidImage(
            "the file is too small to contain a disk image".into(),
        ));
    }

    let file_name = path
        .file_name()
        .map(|name| name.to_string_lossy().to_string())
        .unwrap_or_else(|| path.display().to_string());
    let extension = path
        .extension()
        .map(|value| value.to_string_lossy().to_lowercase())
        .unwrap_or_default();

    let mut file =
        File::open(path).map_err(|_| CoreError::ImageNotFound(path.display().to_string()))?;

    let mut header = [0u8; 512];
    file.read_exact(&mut header)
        .map_err(|error| CoreError::io("reading image header", error))?;

    let has_mbr_signature = header[510] == 0x55 && header[511] == 0xAA;
    let has_protective_mbr = (0..4).any(|index| {
        let offset = 446 + index * 16;
        has_mbr_signature && header[offset + 4] == 0xEE
    });
    let has_boot_code = has_mbr_signature && header[..446].iter().any(|byte| *byte != 0);

    let partition_scheme = if has_protective_mbr {
        Some("gpt".to_string())
    } else if has_mbr_signature {
        Some("mbr".to_string())
    } else {
        None
    };

    // A valid ISO has its PVD at sector 16 and a boot record at 17.
    let mut descriptors = vec![0u8; (SECTOR * 2) as usize];
    let mut is_iso9660 = false;
    let mut volume_label: Option<String> = None;
    let mut has_el_torito = false;
    let mut catalog_lba: Option<u64> = None;

    if size_bytes >= SECTOR * 18 {
        file.seek(SeekFrom::Start(SECTOR * 16))
            .map_err(|error| CoreError::io("seeking to ISO volume descriptor", error))?;
        if file.read_exact(&mut descriptors).is_ok() {
            let primary = &descriptors[..SECTOR as usize];
            if primary[0] == 1 && &primary[1..6] == b"CD001" {
                is_iso9660 = true;
                let raw_label = &primary[40..72];
                let label = String::from_utf8_lossy(raw_label)
                    .trim_matches(|character: char| character == '\0' || character == ' ')
                    .to_string();
                if !label.is_empty() {
                    volume_label = Some(label);
                }
            }

            let boot = &descriptors[SECTOR as usize..];
            if boot[0] == 0 && &boot[1..6] == b"CD001" && &boot[7..30] == b"EL TORITO SPECIFICATION"
            {
                has_el_torito = true;
                let lba = u32::from_le_bytes([boot[71], boot[72], boot[73], boot[74]]);
                if lba > 0 {
                    catalog_lba = Some(lba as u64);
                }
            }
        }
    }

    if extension == "iso" && !is_iso9660 {
        return Err(CoreError::InvalidImage(
            "no ISO 9660 volume descriptor was found; the file may be incomplete, compressed, or not an ISO"
                .into(),
        ));
    }
    if extension == "iso" && size_bytes < SECTOR * 18 {
        return Err(CoreError::InvalidImage(
            "the ISO is too small to contain a boot catalog".into(),
        ));
    }

    let mut supports_uefi = false;
    let mut supports_legacy = has_boot_code;
    if let Some(lba) = catalog_lba {
        let offset = lba.saturating_mul(SECTOR);
        if offset + SECTOR <= size_bytes {
            let mut catalog = vec![0u8; SECTOR as usize];
            if file.seek(SeekFrom::Start(offset)).is_ok()
                && file.read_exact(&mut catalog).is_ok()
                && catalog[0] == 1
            {
                // Validation entry platform ID: 0x00 = BIOS, 0xEF = UEFI.
                match catalog[1] {
                    0x00 => supports_legacy = true,
                    0xEF => supports_uefi = true,
                    _ => {}
                }

                // Section headers start after the validation and default
                // entries. Each 32-byte entry carries a platform ID at +1.
                let mut position = 64usize;
                while position + 32 <= catalog.len() {
                    let header = catalog[position];
                    let platform = catalog[position + 1];
                    if platform == 0xEF {
                        supports_uefi = true;
                    }
                    if platform == 0x00 && (header == 0x90 || header == 0x91) {
                        supports_legacy = true;
                    }
                    if header == 0x91 {
                        break;
                    }
                    position += 32;
                }
            }
        }
    }

    let family = detect_family(volume_label.as_deref(), &file_name);
    let boot_modes = match (supports_uefi, supports_legacy) {
        (true, true) => "both",
        (true, false) => "uefi",
        (false, true) => "legacy",
        (false, false) => "unknown",
    }
    .to_string();

    let mut warnings = Vec::new();
    if !is_iso9660 {
        warnings
            .push("This file has no ISO 9660 signature and will be written as a raw image.".into());
    }
    if is_iso9660 && !has_el_torito {
        warnings
            .push("No El Torito boot record was detected. This ISO may not be bootable.".into());
    }
    if is_iso9660 && !supports_uefi {
        warnings.push("No UEFI boot entry was detected; UEFI-only firmware may reject it.".into());
    }
    if is_iso9660 && !supports_legacy {
        warnings.push(
            "No legacy BIOS boot entry was detected; older BIOS/CSM systems may reject it.".into(),
        );
    }
    if partition_scheme.as_deref() == Some("gpt") {
        warnings
            .push("The image contains a GPT partition table and will be written as GPT.".into());
    }
    if family == "Windows" && partition_scheme.as_deref() == Some("mbr") {
        warnings.push(
            "Windows installation images use their own boot layout. This file will be written unchanged."
                .into(),
        );
    }

    Ok(ImageInfo {
        path: path.display().to_string(),
        file_name,
        size_bytes,
        format: if is_iso9660 {
            "iso9660".into()
        } else {
            "raw".into()
        },
        is_iso9660,
        has_el_torito,
        supports_uefi,
        supports_legacy,
        partition_scheme,
        volume_label,
        family,
        boot_modes,
        warnings,
    })
}

fn detect_family(label: Option<&str>, file_name: &str) -> String {
    let haystack = format!("{} {}", label.unwrap_or(""), file_name).to_lowercase();
    const KNOWN: [(&str, &str); 14] = [
        ("windows", "Windows"),
        ("win11", "Windows"),
        ("win10", "Windows"),
        ("cccoma", "Windows"),
        ("ubuntu", "Ubuntu"),
        ("debian", "Debian"),
        ("fedora", "Fedora"),
        ("linuxmint", "Linux Mint"),
        ("mint", "Linux Mint"),
        ("arch", "Arch Linux"),
        ("manjaro", "Manjaro"),
        ("opensuse", "openSUSE"),
        ("rocky", "Rocky Linux"),
        ("alma", "AlmaLinux"),
    ];
    for (needle, name) in KNOWN {
        if haystack.contains(needle) {
            return name.to_string();
        }
    }
    "Unknown".to_string()
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;

    fn synthetic_iso(platform: u8, label: &str) -> Vec<u8> {
        let sectors = 22usize;
        let mut data = vec![0u8; sectors * SECTOR as usize];

        // Protective/bootable MBR header with a signature. Boot code is only
        // present for BIOS-capable images so the UEFI-only test is meaningful.
        if platform == 0x00 {
            data[0] = 0xEB;
            data[1] = 0x3C;
        }
        data[510] = 0x55;
        data[511] = 0xAA;
        data[446 + 4] = 0x17; // non-EE partition type

        // Primary volume descriptor.
        let pvd = 16 * SECTOR as usize;
        data[pvd] = 1;
        data[pvd + 1..pvd + 6].copy_from_slice(b"CD001");
        data[pvd + 6] = 1;
        let label_bytes = label.as_bytes();
        let copy_len = label_bytes.len().min(32);
        data[pvd + 40..pvd + 40 + copy_len].copy_from_slice(&label_bytes[..copy_len]);

        // El Torito boot record pointing to sector 20.
        let boot = 17 * SECTOR as usize;
        data[boot] = 0;
        data[boot + 1..boot + 6].copy_from_slice(b"CD001");
        data[boot + 6] = 1;
        data[boot + 7..boot + 30].copy_from_slice(b"EL TORITO SPECIFICATION");
        data[boot + 71..boot + 75].copy_from_slice(&20u32.to_le_bytes());

        // Boot catalog.
        let catalog = 20 * SECTOR as usize;
        data[catalog] = 1; // validation entry
        data[catalog + 1] = platform;
        data[catalog + 30] = 0x55;
        data[catalog + 31] = 0xAA;
        // A default entry with media type 0.
        data[catalog + 32] = 0x88;
        // Section header for an additional EFI entry, when requested.
        if platform == 0xEF {
            data[catalog + 64] = 0x91;
            data[catalog + 65] = 0xEF;
        }

        data
    }

    fn write_temp(content: &[u8], extension: &str) -> (tempfile::TempDir, std::path::PathBuf) {
        let dir = tempfile::tempdir().expect("temp dir");
        let path = dir.path().join(format!("test-image.{extension}"));
        let mut file = File::create(&path).expect("create image");
        file.write_all(content).expect("write image");
        (dir, path)
    }

    #[test]
    fn probes_a_legacy_hybrid_iso() {
        let (dir, path) = write_temp(&synthetic_iso(0x00, "UBUNTU 24_04"), "iso");
        let info = probe_image(&path).expect("probe");
        assert!(info.is_iso9660);
        assert!(info.has_el_torito);
        assert!(info.supports_legacy);
        assert!(!info.supports_uefi);
        assert_eq!(info.partition_scheme.as_deref(), Some("mbr"));
        assert_eq!(info.volume_label.as_deref(), Some("UBUNTU 24_04"));
        assert_eq!(info.family, "Ubuntu");
        drop(dir);
    }

    #[test]
    fn detects_uefi_boot_catalog() {
        let (dir, path) = write_temp(&synthetic_iso(0xEF, "WIN11"), "iso");
        let info = probe_image(&path).expect("probe");
        assert!(info.supports_uefi);
        assert_eq!(info.boot_modes, "uefi");
        assert_eq!(info.family, "Windows");
        drop(dir);
    }

    #[test]
    fn detects_gpt_protective_mbr() {
        let mut data = synthetic_iso(0xEF, "DEBIAN 12");
        data[446 + 4] = 0xEE;
        let (dir, path) = write_temp(&data, "iso");
        let info = probe_image(&path).expect("probe");
        assert_eq!(info.partition_scheme.as_deref(), Some("gpt"));
        assert_eq!(info.family, "Debian");
        drop(dir);
    }

    #[test]
    fn rejects_a_fake_iso() {
        let (dir, path) = write_temp(&vec![0u8; 40 * 1024], "iso");
        let error = probe_image(&path).expect_err("should reject");
        assert!(matches!(error, CoreError::InvalidImage(_)));
        drop(dir);
    }

    #[test]
    fn accepts_raw_images_without_iso_signature() {
        let (dir, path) = write_temp(&vec![7u8; 4096], "img");
        let info = probe_image(&path).expect("probe");
        assert_eq!(info.format, "raw");
        assert!(!info.is_iso9660);
        assert!(info
            .warnings
            .iter()
            .any(|warning| warning.contains("raw image")));
        drop(dir);
    }

    #[test]
    fn rejects_missing_files() {
        let error = probe_image(Path::new("/definitely/not/here.iso")).expect_err("missing");
        assert!(matches!(error, CoreError::ImageNotFound(_)));
    }
}
