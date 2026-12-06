use std::fs;
use std::path::{Path, PathBuf};
use tempfile::TempDir;

/// Isolated workspace for Rust command tests.
pub struct TempWorkspace {
    root: TempDir,
}

impl TempWorkspace {
    pub fn new() -> Self {
        Self {
            root: TempDir::new().expect("create temp workspace"),
        }
    }

    pub fn path(&self) -> &Path {
        self.root.path()
    }

    pub fn dir(&self, relative: &str) -> PathBuf {
        let path = self.path().join(relative);
        fs::create_dir_all(&path).expect("create temp directory");
        path
    }

    pub fn file(&self, relative: &str, content: &str) -> PathBuf {
        let path = self.path().join(relative);
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent).expect("create temp file parent");
        }
        fs::write(&path, content).expect("write temp file");
        path
    }

    pub fn canonical(&self, relative: &str) -> PathBuf {
        fs::canonicalize(self.path().join(relative)).expect("canonicalize temp path")
    }
}

impl Default for TempWorkspace {
    fn default() -> Self {
        Self::new()
    }
}

/// Isolated app-data directory for settings, session, and draft tests.
pub struct TempAppData {
    root: TempDir,
}

impl TempAppData {
    pub fn new() -> Self {
        Self {
            root: TempDir::new().expect("create temp app data"),
        }
    }

    pub fn path(&self) -> &Path {
        self.root.path()
    }

    pub fn settings_path(&self) -> PathBuf {
        self.path().join("settings.json")
    }

    pub fn session_path(&self) -> PathBuf {
        self.path().join("session.json")
    }

    pub fn draft_path(&self, id: &str) -> PathBuf {
        self.path().join("drafts").join(format!("{id}.md"))
    }
}

impl Default for TempAppData {
    fn default() -> Self {
        Self::new()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::commands::AppState;

    #[test]
    fn temp_workspace_isolates_files() {
        let root;
        {
            let workspace = TempWorkspace::new();
            root = workspace.path().to_path_buf();

            let file = workspace.file("nested/note.md", "# Note");
            assert_eq!(
                fs::read_to_string(&file).unwrap(),
                "# Note",
                "AT-00.2.1-1: temp workspace stores file content"
            );
            assert_eq!(
                workspace.canonical("nested/note.md"),
                fs::canonicalize(&file).unwrap()
            );
            assert!(workspace.dir("assets").is_dir());
        }
        assert!(!root.exists());
    }

    #[test]
    fn temp_app_data_isolates_paths() {
        let first = TempAppData::new();
        let second = TempAppData::new();

        assert_ne!(first.path(), second.path());
        assert_eq!(first.settings_path(), first.path().join("settings.json"));
        assert_eq!(first.session_path(), first.path().join("session.json"));
        assert!(
            first
                .draft_path("untitled-1")
                .ends_with("drafts/untitled-1.md")
        );
    }

    #[test]
    fn app_state_app_data_is_isolated() {
        let app_data = TempAppData::new();
        let state = AppState::with_app_data_dir(app_data.path().to_path_buf());

        assert_eq!(
            state.app_data_dir().unwrap(),
            Some(app_data.path().to_path_buf())
        );
        assert_eq!(AppState::default().app_data_dir().unwrap(), None);
    }
}
