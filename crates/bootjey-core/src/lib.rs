//! Core logic for Universal USB Boot Creator.
//!
//! This crate contains everything that touches disks, images, and validation.
//! It has no Tauri dependency so it can be compiled and tested on its own.
//!
//! The guiding rule: report what is true. Enumeration returns only devices the
//! platform exposes as removable, images are probed rather than guessed, and a
//! write is never reported as successful unless it was flushed and, when
//! requested, read back and compared.

pub mod device;
pub mod error;
pub mod iso;
pub mod safety;
pub mod unmount;
pub mod writer;

pub use device::{is_elevated, list_devices, revalidate_device, DeviceInfo};
pub use error::{CoreError, CoreResult};
pub use iso::{probe_image, ImageInfo};
pub use safety::{validate, ValidationReport, WriteRequest};
pub use writer::{write_image, ProgressEvent, WriteOptions, WriteOutcome};

/// Version reported by the desktop app.
pub const VERSION: &str = env!("CARGO_PKG_VERSION");
