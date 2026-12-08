//! Tauri command layer.
//!
//! The commands are intentionally thin: validate the shape of the request,
//! call `bootjey-core`, and translate errors into a stable code plus a message
//! the UI can show. They never build shell commands from user input.

use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;

use bootjey_core::{
    DeviceInfo, ImageInfo, ProgressEvent, ValidationReport, WriteOptions, WriteOutcome,
    WriteRequest,
};
use serde::Serialize;
use tauri::ipc::Channel;
use tauri::{AppHandle, Manager};

use crate::logging;
use crate::state::AppState;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ApiError {
    pub code: String,
    pub message: String,
}

impl ApiError {
    pub fn new(code: impl Into<String>, message: impl Into<String>) -> Self {
        Self {
            code: code.into(),
            message: message.into(),
        }
    }
}

impl From<bootjey_core::CoreError> for ApiError {
    fn from(error: bootjey_core::CoreError) -> Self {
        Self {
            code: error.code().to_string(),
            message: error.to_string(),
        }
    }
}

impl From<std::io::Error> for ApiError {
    fn from(error: std::io::Error) -> Self {
        Self {
            code: "io_error".into(),
            message: error.to_string(),
        }
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppInfoDto {
    pub name: String,
    pub version: String,
    pub core_version: String,
    pub platform: String,
    pub elevated: bool,
    pub log_path: String,
    pub data_dir: String,
    pub backend: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LogContents {
    pub path: String,
    pub lines: Vec<String>,
}

#[tauri::command]
pub fn app_info(app: AppHandle) -> Result<AppInfoDto, ApiError> {
    let data_dir = app
        .path()
        .app_data_dir()
        .map_err(|error| ApiError::new("path_unavailable", error.to_string()))?;
    let log_path = logging::log_path(&app).map_err(ApiError::from)?;

    Ok(AppInfoDto {
        name: "Universal USB Boot Creator".into(),
        version: app.package_info().version.to_string(),
        core_version: bootjey_core::VERSION.to_string(),
        platform: std::env::consts::OS.to_string(),
        elevated: bootjey_core::is_elevated(),
        log_path: log_path.display().to_string(),
        data_dir: data_dir.display().to_string(),
        backend: "bootjey-core · raw image writer".into(),
    })
}

#[tauri::command]
pub fn list_devices(app: AppHandle) -> Result<Vec<DeviceInfo>, ApiError> {
    match bootjey_core::list_devices() {
        Ok(devices) => {
            logging::append(
                &app,
                "INFO",
                &format!("Enumerated {} removable device(s)", devices.len()),
            );
            Ok(devices)
        }
        Err(error) => {
            logging::append(
                &app,
                "ERROR",
                &format!("Device enumeration failed: {error}"),
            );
            Err(error.into())
        }
    }
}

#[tauri::command]
pub fn inspect_image(app: AppHandle, path: String) -> Result<ImageInfo, ApiError> {
    let trimmed = path.trim();
    if trimmed.is_empty() {
        return Err(ApiError::new("invalid_path", "No image path was provided."));
    }
    let image_path = PathBuf::from(trimmed);
    if !image_path.is_absolute() {
        return Err(ApiError::new(
            "invalid_path",
            "The image path must be absolute. Choose the file with the file picker.",
        ));
    }

    match bootjey_core::probe_image(&image_path) {
        Ok(info) => {
            logging::append(
                &app,
                "INFO",
                &format!(
                    "Inspected image {}: format={} scheme={:?} boot={} size={}",
                    info.file_name,
                    info.format,
                    info.partition_scheme,
                    info.boot_modes,
                    info.size_bytes
                ),
            );
            Ok(info)
        }
        Err(error) => {
            logging::append(
                &app,
                "WARN",
                &format!(
                    "Image inspection failed for {}: {error}",
                    image_path.display()
                ),
            );
            Err(error.into())
        }
    }
}

#[tauri::command]
pub fn validate_write(app: AppHandle, request: WriteRequest) -> Result<ValidationReport, ApiError> {
    match bootjey_core::validate(&request) {
        Ok(report) => {
            logging::append(
                &app,
                "INFO",
                &format!(
                    "Validation passed: device={} image={} scheme={:?} verify={}",
                    report.device.id,
                    report.image.file_name,
                    report.effective_scheme,
                    request.verify
                ),
            );
            for line in &report.plan {
                logging::append(&app, "INFO", &format!("Plan: {line}"));
            }
            for warning in &report.warnings {
                logging::append(&app, "WARN", &format!("Plan warning: {warning}"));
            }
            Ok(report)
        }
        Err(error) => {
            logging::append(
                &app,
                "WARN",
                &format!(
                    "Validation refused for device={} image={}: [{}] {error}",
                    request.device_id,
                    request.image_path,
                    error.code()
                ),
            );
            Err(error.into())
        }
    }
}

#[tauri::command]
pub async fn write_image(
    app: AppHandle,
    request: WriteRequest,
    channel: Channel<ProgressEvent>,
) -> Result<WriteOutcome, ApiError> {
    let cancel = Arc::new(AtomicBool::new(false));

    {
        let state = app.state::<AppState>();
        let mut slot = state
            .job
            .lock()
            .map_err(|_| ApiError::new("state_poisoned", "The write lock is unavailable."))?;
        if slot.is_some() {
            return Err(ApiError::new(
                "write_in_progress",
                "Another write is already running. Wait for it to finish or cancel it first.",
            ));
        }
        *slot = Some(cancel.clone());
    }

    let verify = request.verify;
    logging::append(
        &app,
        "INFO",
        &format!(
            "Write started: device={} image={} scheme={} verify={verify}",
            request.device_id, request.image_path, request.scheme
        ),
    );

    let cancel_for_job = cancel.clone();
    let join = tauri::async_runtime::spawn_blocking(move || {
        let mut emit = move |event: ProgressEvent| {
            let _ = channel.send(event);
        };
        bootjey_core::write_image(
            &request,
            &cancel_for_job,
            &mut emit,
            &WriteOptions { verify },
        )
    })
    .await;

    {
        let state = app.state::<AppState>();
        if let Ok(mut slot) = state.job.lock() {
            *slot = None;
        };
    }

    match join {
        Ok(Ok((report, outcome))) => {
            logging::append(
                &app,
                "INFO",
                &format!(
                    "Write finished: device={} bytes={} verified={} sha256={} duration_ms={}",
                    report.device.id,
                    outcome.bytes_written,
                    outcome.verified,
                    outcome.sha256,
                    outcome.duration_ms
                ),
            );
            Ok(outcome)
        }
        Ok(Err(error)) => {
            logging::append(
                &app,
                "ERROR",
                &format!("Write failed [{}]: {error}", error.code()),
            );
            Err(error.into())
        }
        Err(error) => {
            logging::append(&app, "ERROR", &format!("Write task crashed: {error}"));
            Err(ApiError::new(
                "write_task_crashed",
                "The write task stopped unexpectedly. The drive may be partially written.",
            ))
        }
    }
}

#[tauri::command]
pub fn cancel_write(app: AppHandle) -> Result<(), ApiError> {
    let state = app.state::<AppState>();
    let slot = state
        .job
        .lock()
        .map_err(|_| ApiError::new("state_poisoned", "The write lock is unavailable."))?;
    match slot.as_ref() {
        Some(flag) => {
            flag.store(true, Ordering::SeqCst);
            logging::append(&app, "WARN", "Cancellation requested for the active write");
            Ok(())
        }
        None => Err(ApiError::new(
            "no_active_write",
            "There is no active write to cancel.",
        )),
    }
}

#[tauri::command]
pub fn read_logs(app: AppHandle, limit: Option<usize>) -> Result<LogContents, ApiError> {
    let limit = limit.unwrap_or(500).clamp(1, 5000);
    let (path, lines) = logging::read(&app, limit)?;
    Ok(LogContents {
        path: path.display().to_string(),
        lines,
    })
}

#[tauri::command]
pub fn clear_logs(app: AppHandle) -> Result<(), ApiError> {
    let path = logging::clear(&app)?;
    logging::append(
        &app,
        "INFO",
        &format!("Log cleared by the user ({})", path.display()),
    );
    Ok(())
}
