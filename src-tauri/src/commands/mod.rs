pub mod app;
pub mod file;

use std::path::PathBuf;
use std::sync::Mutex;

#[derive(Debug, Default)]
struct AppStateInner {
    current_file: Option<PathBuf>,
    workspace_root: Option<PathBuf>,
}

/// Canonical paths the renderer is allowed to write.
///
/// The renderer is untrusted, so `save_file` only writes to the currently open file or
/// somewhere inside the open workspace. Paths are canonicalized before they are recorded.
#[derive(Debug, Default)]
pub struct AppState {
    inner: Mutex<AppStateInner>,
}

impl AppState {
    pub fn current_file(&self) -> Result<Option<PathBuf>, String> {
        self.inner
            .lock()
            .map(|inner| inner.current_file.clone())
            .map_err(|_| "App state lock poisoned".to_string())
    }

    pub fn workspace_root(&self) -> Result<Option<PathBuf>, String> {
        self.inner
            .lock()
            .map(|inner| inner.workspace_root.clone())
            .map_err(|_| "App state lock poisoned".to_string())
    }

    pub fn set_current_file(&self, path: PathBuf) -> Result<(), String> {
        self.inner
            .lock()
            .map(|mut inner| inner.current_file = Some(path))
            .map_err(|_| "App state lock poisoned".to_string())
    }

    pub fn set_workspace_root(&self, path: PathBuf) -> Result<(), String> {
        self.inner
            .lock()
            .map(|mut inner| inner.workspace_root = Some(path))
            .map_err(|_| "App state lock poisoned".to_string())
    }
}
