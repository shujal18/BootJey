//! Minimal local logging.
//!
//! Lines are appended to `<app data>/bootjey.log` and rotated once at 2 MiB.
//! Nothing is sent over the network. The log deliberately records operations
//! and errors, not image or USB contents.

use std::fs::{self, OpenOptions};
use std::io::{self, Write};
use std::path::{Path, PathBuf};

use tauri::Manager;

pub const MAX_LOG_BYTES: u64 = 2 * 1024 * 1024;

pub fn log_path(app: &tauri::AppHandle) -> io::Result<PathBuf> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|error| io::Error::other(format!("could not resolve app data dir: {error}")))?;
    fs::create_dir_all(&dir)?;
    Ok(dir.join("bootjey.log"))
}

pub fn append(app: &tauri::AppHandle, level: &str, message: &str) {
    let Ok(path) = log_path(app) else {
        return;
    };
    rotate_if_needed(&path);
    let Ok(mut file) = OpenOptions::new().create(true).append(true).open(&path) else {
        return;
    };
    let timestamp = time::OffsetDateTime::now_utc()
        .format(&time::format_description::well_known::Rfc3339)
        .unwrap_or_else(|_| "unknown-time".to_string());
    let _ = writeln!(file, "[{timestamp}] [{level}] {message}");
}

fn rotate_if_needed(path: &Path) {
    let too_large = fs::metadata(path)
        .map(|meta| meta.len() > MAX_LOG_BYTES)
        .unwrap_or(false);
    if !too_large {
        return;
    }
    let backup = path.with_extension("log.1");
    let _ = fs::remove_file(&backup);
    let _ = fs::rename(path, backup);
}

pub fn read(app: &tauri::AppHandle, limit: usize) -> io::Result<(PathBuf, Vec<String>)> {
    let path = log_path(app)?;
    let contents = match fs::read_to_string(&path) {
        Ok(contents) => contents,
        Err(error) if error.kind() == io::ErrorKind::NotFound => String::new(),
        Err(error) => return Err(error),
    };
    let mut lines: Vec<String> = contents
        .lines()
        .rev()
        .take(limit.max(1))
        .map(str::to_string)
        .collect();
    lines.reverse();
    Ok((path, lines))
}

pub fn clear(app: &tauri::AppHandle) -> io::Result<PathBuf> {
    let path = log_path(app)?;
    OpenOptions::new()
        .create(true)
        .write(true)
        .truncate(true)
        .open(&path)?;
    Ok(path)
}
