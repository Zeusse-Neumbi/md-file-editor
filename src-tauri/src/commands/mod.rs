pub mod app;
pub mod file;

use std::path::PathBuf;
use std::sync::Mutex;

#[derive(Debug, Default)]
struct AppStateInner {
    current_file: Option<PathBuf>,
    workspace_root: Option<PathBuf>,
    app_data_dir: Option<PathBuf>,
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

    pub fn set_app_data_dir(&self, path: PathBuf) -> Result<(), String> {
        self.inner
            .lock()
            .map(|mut inner| inner.app_data_dir = Some(path))
            .map_err(|_| "App state lock poisoned".to_string())
    }

    #[cfg(test)]
    pub fn with_app_data_dir(path: PathBuf) -> Self {
        let state = Self::default();
        if let Ok(mut inner) = state.inner.lock() {
            inner.app_data_dir = Some(path);
        }
        state
    }

    #[cfg(test)]
    pub fn app_data_dir(&self) -> Result<Option<PathBuf>, String> {
        self.inner
            .lock()
            .map(|inner| inner.app_data_dir.clone())
            .map_err(|_| "App state lock poisoned".to_string())
    }
}
