use std::sync::atomic::AtomicBool;
use std::sync::{Arc, Mutex};

/// Holds the cancellation flag for the single allowed write job.
///
/// A second concurrent write is rejected so two windows (or a double click)
/// cannot open the same device twice.
#[derive(Default)]
pub struct AppState {
    pub job: Mutex<Option<Arc<AtomicBool>>>,
}
