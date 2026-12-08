use std::io;

/// Errors surfaced to the UI. Each variant carries enough context to tell the
/// user what happened and what is safe to do next.
#[derive(Debug, thiserror::Error)]
pub enum CoreError {
    #[error("The selected device path is not a valid removable-disk identifier: {0}")]
    InvalidDevicePath(String),

    #[error("The device is no longer connected: {0}")]
    DeviceNotFound(String),

    #[error("Refusing to write to a system disk: {0}")]
    SystemDisk(String),

    #[error("The selected device is not removable media: {0}")]
    NotRemovable(String),

    #[error("The image needs {required} bytes but the device only has {available} bytes")]
    InsufficientCapacity { required: u64, available: u64 },

    #[error("The confirmation text does not match the device identifier")]
    ConfirmationMismatch,

    #[error("You must acknowledge that writing erases the device")]
    EraseNotAcknowledged,

    #[error("Image not found or unreadable: {0}")]
    ImageNotFound(String),

    #[error("Invalid image: {0}")]
    InvalidImage(String),

    #[error("Unsupported partition scheme: {0}")]
    UnsupportedScheme(String),

    #[error("Unsupported boot mode: {0}")]
    UnsupportedBootMode(String),

    #[error("The image is stored on the target device. Move it to an internal disk first: {0}")]
    ImageOnTarget(String),

    #[error("Permission denied: {0}. Restart the application with administrator/root privileges and try again.")]
    PermissionDenied(String),

    #[error("The device is busy: {0}. Close programs using it and try again.")]
    DeviceBusy(String),

    #[error("Operation cancelled after {bytes_written} bytes were written")]
    Cancelled { bytes_written: u64 },

    #[error("Write failed after {bytes_written} bytes: {message}")]
    WriteFailed { bytes_written: u64, message: String },

    #[error("Verification failed: the data read back does not match the image")]
    VerificationMismatch,

    #[error("Device capacity changed since it was selected (expected {expected} bytes, found {actual} bytes)")]
    DeviceChanged { expected: u64, actual: u64 },

    #[error("Unsupported platform operation: {0}")]
    UnsupportedPlatform(String),

    #[error("I/O error while {context}: {source}")]
    Io {
        context: String,
        #[source]
        source: io::Error,
    },

    #[error("{0}")]
    Message(String),
}

impl CoreError {
    /// Stable machine-readable code for the frontend and logs.
    pub fn code(&self) -> &'static str {
        match self {
            Self::InvalidDevicePath(_) => "invalid_device_path",
            Self::DeviceNotFound(_) => "device_not_found",
            Self::SystemDisk(_) => "system_disk",
            Self::NotRemovable(_) => "not_removable",
            Self::InsufficientCapacity { .. } => "insufficient_capacity",
            Self::ConfirmationMismatch => "confirmation_mismatch",
            Self::EraseNotAcknowledged => "erase_not_acknowledged",
            Self::ImageNotFound(_) => "image_not_found",
            Self::InvalidImage(_) => "invalid_image",
            Self::UnsupportedScheme(_) => "unsupported_scheme",
            Self::UnsupportedBootMode(_) => "unsupported_boot_mode",
            Self::ImageOnTarget(_) => "image_on_target",
            Self::PermissionDenied(_) => "permission_denied",
            Self::DeviceBusy(_) => "device_busy",
            Self::Cancelled { .. } => "cancelled",
            Self::WriteFailed { .. } => "write_failed",
            Self::VerificationMismatch => "verification_mismatch",
            Self::DeviceChanged { .. } => "device_changed",
            Self::UnsupportedPlatform(_) => "unsupported_platform",
            Self::Io { .. } => "io_error",
            Self::Message(_) => "error",
        }
    }

    pub fn io(context: impl Into<String>, source: io::Error) -> Self {
        if source.kind() == io::ErrorKind::PermissionDenied {
            return Self::PermissionDenied(source.to_string());
        }
        Self::Io {
            context: context.into(),
            source,
        }
    }
}

pub type CoreResult<T> = Result<T, CoreError>;
