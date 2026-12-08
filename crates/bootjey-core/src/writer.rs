//! Raw image writing with progress, cancellation, and SHA-256 verification.
//!
//! The writer copies the image byte-for-byte to the target. It never creates a
//! filesystem or rewrites a partition table: the image is the source of truth
//! for both. That keeps the result identical to what the image vendor tested.

use std::fs::{File, OpenOptions};
use std::io::{self, Read, Seek, SeekFrom, Write};
use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Instant;

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

use crate::device::human_bytes;
use crate::error::{CoreError, CoreResult};
use crate::iso::ImageInfo;
use crate::safety::{self, ValidationReport, WriteRequest};

pub const CHUNK_SIZE: usize = 1024 * 1024;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct ProgressEvent {
    /// preparing | unmounting | writing | syncing | verifying | done
    pub phase: String,
    pub bytes_done: u64,
    pub total_bytes: u64,
    /// 0–100. Saturates at 100 only when the phase is done.
    pub percent: u8,
    pub message: String,
}

impl ProgressEvent {
    fn new(phase: &str, bytes_done: u64, total_bytes: u64, message: String) -> Self {
        let percent = bytes_done
            .min(total_bytes)
            .saturating_mul(100)
            .checked_div(total_bytes)
            .unwrap_or(0) as u8;
        Self {
            phase: phase.to_string(),
            bytes_done,
            total_bytes,
            percent,
            message,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct WriteOutcome {
    pub bytes_written: u64,
    pub verified: bool,
    /// SHA-256 of the source stream, lowercase hex.
    pub sha256: String,
    pub duration_ms: u64,
}

#[derive(Debug, Clone)]
pub struct WriteOptions {
    pub verify: bool,
}

impl Default for WriteOptions {
    fn default() -> Self {
        Self { verify: true }
    }
}

/// The full, validated write pipeline used by the app.
///
/// Order matters: validate, unmount, open, write, sync, verify. Any failure
/// before a handle is opened leaves the device untouched.
pub fn write_image(
    request: &WriteRequest,
    cancel: &AtomicBool,
    progress: &mut dyn FnMut(ProgressEvent),
    options: &WriteOptions,
) -> CoreResult<(ValidationReport, WriteOutcome)> {
    progress(ProgressEvent::new(
        "preparing",
        0,
        0,
        "Validating the request".into(),
    ));
    let report = safety::validate(request)?;

    progress(ProgressEvent::new(
        "unmounting",
        0,
        report.image.size_bytes,
        if report.device.mountpoints.is_empty() {
            "No mounted volumes to unmount".into()
        } else {
            format!("Unmounting {}", report.device.mountpoints.join(", "))
        },
    ));
    crate::unmount::unmount_target(&report.device)?;

    let outcome = write_image_to_path(
        Path::new(&request.image_path),
        Path::new(&report.device.path),
        &report.image,
        cancel,
        progress,
        options,
    )?;

    Ok((report, outcome))
}

/// Low-level writer that copies `image_path` to `target_path`.
///
/// Used directly by tests with a regular file target, and by [`write_image`]
/// with a raw device. It deliberately does not unmount or validate.
pub fn write_image_to_path(
    image_path: &Path,
    target_path: &Path,
    image: &ImageInfo,
    cancel: &AtomicBool,
    progress: &mut dyn FnMut(ProgressEvent),
    options: &WriteOptions,
) -> CoreResult<WriteOutcome> {
    let started = Instant::now();
    let total = image.size_bytes;

    let mut source = File::open(image_path)
        .map_err(|_| CoreError::ImageNotFound(image_path.display().to_string()))?;
    let mut target = OpenOptions::new()
        .write(true)
        .open(target_path)
        .map_err(|error| map_open_error(error, target_path))?;

    let mut hasher = Sha256::new();
    let mut buffer = vec![0u8; CHUNK_SIZE];
    let mut written: u64 = 0;

    loop {
        if cancel.load(Ordering::SeqCst) {
            let _ = target.sync_all();
            return Err(CoreError::Cancelled {
                bytes_written: written,
            });
        }

        let read = match source.read(&mut buffer) {
            Ok(0) => break,
            Ok(read) => read,
            Err(error) if error.kind() == io::ErrorKind::Interrupted => continue,
            Err(error) => {
                return Err(CoreError::io("reading the image", error));
            }
        };
        hasher.update(&buffer[..read]);

        if let Err(error) = target.write_all(&buffer[..read]) {
            return Err(CoreError::WriteFailed {
                bytes_written: written,
                message: error.to_string(),
            });
        }
        written += read as u64;

        progress(ProgressEvent::new(
            "writing",
            written,
            total,
            format!("Writing {} of {}", human_bytes(written), human_bytes(total)),
        ));
    }

    let sha256 = hex(&hasher.finalize());

    progress(ProgressEvent::new(
        "syncing",
        written,
        total,
        "Flushing to the device".into(),
    ));
    if let Err(error) = target.sync_all() {
        return Err(CoreError::WriteFailed {
            bytes_written: written,
            message: format!("flush failed: {error}"),
        });
    }
    drop(target);

    let mut verified = false;
    if options.verify {
        progress(ProgressEvent::new(
            "verifying",
            0,
            written,
            "Reading the device back".into(),
        ));
        verified = verify_target(target_path, written, &sha256, progress)?;
        if !verified {
            return Err(CoreError::VerificationMismatch);
        }
    }

    progress(ProgressEvent::new(
        "done",
        written,
        total,
        if verified {
            "Write completed and verified".into()
        } else {
            "Write completed (not verified)".into()
        },
    ));

    Ok(WriteOutcome {
        bytes_written: written,
        verified,
        sha256,
        duration_ms: started.elapsed().as_millis() as u64,
    })
}

/// Reads `length` bytes back from `target_path` and compares their SHA-256 with
/// the source digest that was captured while writing.
fn verify_target(
    target_path: &Path,
    length: u64,
    expected_sha256: &str,
    progress: &mut dyn FnMut(ProgressEvent),
) -> CoreResult<bool> {
    let mut target = OpenOptions::new()
        .read(true)
        .open(target_path)
        .map_err(|error| map_open_error(error, target_path))?;
    target
        .seek(SeekFrom::Start(0))
        .map_err(|error| CoreError::io("rewinding the device for verification", error))?;

    let mut buffer = vec![0u8; CHUNK_SIZE];
    let mut remaining = length;
    let mut checked: u64 = 0;
    let mut target_hasher = Sha256::new();

    while remaining > 0 {
        let want = remaining.min(CHUNK_SIZE as u64) as usize;
        match target.read(&mut buffer[..want]) {
            Ok(0) => break,
            Ok(read) => {
                target_hasher.update(&buffer[..read]);
                checked += read as u64;
                remaining -= read as u64;
                progress(ProgressEvent::new(
                    "verifying",
                    checked,
                    length,
                    format!(
                        "Verifying {} of {}",
                        human_bytes(checked),
                        human_bytes(length)
                    ),
                ));
            }
            Err(error) if error.kind() == io::ErrorKind::Interrupted => continue,
            Err(error) => return Err(CoreError::io("reading back the device", error)),
        }
    }

    if checked != length {
        return Ok(false);
    }

    // Compare the read-back digest with the digest captured while writing.
    // Both cover exactly `length` bytes, so a mismatch means the device did not
    // store what was sent (bad flash, cable, or truncated write).
    Ok(hex(&target_hasher.finalize()) == expected_sha256)
}

fn map_open_error(error: io::Error, path: &Path) -> CoreError {
    match error.kind() {
        io::ErrorKind::PermissionDenied => CoreError::PermissionDenied(path.display().to_string()),
        io::ErrorKind::NotFound => CoreError::DeviceNotFound(path.display().to_string()),
        _ => CoreError::io(format!("opening {}", path.display()), error),
    }
}

fn hex(bytes: &[u8]) -> String {
    let mut output = String::with_capacity(bytes.len() * 2);
    for byte in bytes {
        use std::fmt::Write as _;
        let _ = write!(output, "{byte:02x}");
    }
    output
}

#[cfg(test)]
mod tests {
    use super::*;

    fn image_info(size: u64) -> ImageInfo {
        ImageInfo {
            path: "/tmp/source.img".into(),
            file_name: "source.img".into(),
            size_bytes: size,
            format: "raw".into(),
            is_iso9660: false,
            has_el_torito: false,
            supports_uefi: false,
            supports_legacy: false,
            partition_scheme: None,
            volume_label: None,
            family: "Unknown".into(),
            boot_modes: "unknown".into(),
            warnings: Vec::new(),
        }
    }

    fn make_source(dir: &tempfile::TempDir, size: usize) -> std::path::PathBuf {
        let path = dir.path().join("source.img");
        let mut file = File::create(&path).expect("create source");
        let data: Vec<u8> = (0..size).map(|index| (index % 251) as u8).collect();
        file.write_all(&data).expect("write source");
        path
    }

    #[test]
    fn writes_and_verifies_a_regular_file() {
        let dir = tempfile::tempdir().expect("tempdir");
        let size = CHUNK_SIZE * 2 + 1234;
        let source = make_source(&dir, size);
        let target = dir.path().join("target.img");
        File::create(&target)
            .expect("create target")
            .set_len(size as u64)
            .expect("size target");

        let cancel = AtomicBool::new(false);
        let mut events = Vec::new();
        let outcome = write_image_to_path(
            &source,
            &target,
            &image_info(size as u64),
            &cancel,
            &mut |event| events.push(event),
            &WriteOptions { verify: true },
        )
        .expect("write should succeed");

        assert_eq!(outcome.bytes_written, size as u64);
        assert!(outcome.verified);
        assert_eq!(outcome.sha256.len(), 64);
        assert!(events.iter().any(|event| event.phase == "writing"));
        assert!(events.iter().any(|event| event.phase == "verifying"));
        assert_eq!(
            events.last().map(|event| event.phase.as_str()),
            Some("done")
        );

        let source_bytes = std::fs::read(&source).unwrap();
        let target_bytes = std::fs::read(&target).unwrap();
        assert_eq!(&target_bytes[..size], &source_bytes[..]);
    }

    #[test]
    fn cancellation_reports_bytes_written() {
        let dir = tempfile::tempdir().expect("tempdir");
        let size = CHUNK_SIZE * 4;
        let source = make_source(&dir, size);
        let target = dir.path().join("target.img");
        File::create(&target)
            .expect("create target")
            .set_len(size as u64)
            .expect("size target");

        let cancel = AtomicBool::new(false);
        let mut count = 0;
        let result = write_image_to_path(
            &source,
            &target,
            &image_info(size as u64),
            &cancel,
            &mut |_| {
                count += 1;
                // Cancel after the first chunk.
                if count >= 1 {
                    cancel.store(true, Ordering::SeqCst);
                }
            },
            &WriteOptions { verify: false },
        );

        match result {
            Err(CoreError::Cancelled { bytes_written }) => {
                assert!(bytes_written <= size as u64);
            }
            other => panic!("expected cancellation, got {other:?}"),
        }
    }

    #[test]
    fn reports_missing_source() {
        let dir = tempfile::tempdir().expect("tempdir");
        let target = dir.path().join("target.img");
        File::create(&target).unwrap().set_len(1024).unwrap();
        let cancel = AtomicBool::new(false);
        let result = write_image_to_path(
            Path::new("/definitely/missing.img"),
            &target,
            &image_info(1024),
            &cancel,
            &mut |_| {},
            &WriteOptions { verify: false },
        );
        assert!(matches!(result, Err(CoreError::ImageNotFound(_))));
    }

    #[test]
    fn hex_encoding_is_lowercase() {
        assert_eq!(hex(&[0x00, 0xab, 0xff]), "00abff");
    }
}
