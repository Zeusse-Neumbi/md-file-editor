use serde::Serialize;

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct StartupTarget {
    pub path: String,
    pub is_dir: bool,
}

fn startup_target_from(value: Option<String>) -> Option<StartupTarget> {
    let path = value?;
    if path.trim().is_empty() {
        return None;
    }

    let target = std::path::Path::new(&path);
    if !target.exists() {
        return None;
    }

    let is_dir = target.is_dir();
    Some(StartupTarget { path, is_dir })
}

/// Development-only startup path used by UI automation.
/// Reads `MD_EDITOR_OPEN_PATH`; returns `None` in release builds.
#[tauri::command]
pub fn get_dev_startup_target() -> Option<StartupTarget> {
    if !cfg!(debug_assertions) {
        return None;
    }

    startup_target_from(std::env::var("MD_EDITOR_OPEN_PATH").ok())
}

#[tauri::command]
pub fn get_app_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

#[tauri::command]
pub fn get_app_name() -> String {
    "MD Editor".to_string()
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::TempDir;

    #[test]
    fn test_get_app_version() {
        assert_eq!(get_app_version(), env!("CARGO_PKG_VERSION"));
    }

    #[test]
    fn test_get_app_name() {
        assert_eq!(get_app_name(), "MD Editor");
    }

    #[test]
    fn test_startup_target_from_file() {
        let dir = TempDir::new().unwrap();
        let path = dir.path().join("note.md");
        std::fs::write(&path, "# Note").unwrap();

        let target = startup_target_from(Some(path.to_string_lossy().to_string())).unwrap();
        assert!(!target.is_dir);
        assert_eq!(target.path, path.to_string_lossy());
    }

    #[test]
    fn test_startup_target_from_directory() {
        let dir = TempDir::new().unwrap();
        let target = startup_target_from(Some(dir.path().to_string_lossy().to_string())).unwrap();
        assert!(target.is_dir);
    }

    #[test]
    fn test_startup_target_from_missing_path() {
        let target = startup_target_from(Some("/definitely/not/here.md".to_string()));
        assert!(target.is_none());
    }

    #[test]
    fn test_startup_target_from_empty_path() {
        assert!(startup_target_from(Some("".to_string())).is_none());
        assert!(startup_target_from(Some("   ".to_string())).is_none());
        assert!(startup_target_from(None).is_none());
    }

    #[test]
    fn test_startup_target_serializes_for_frontend() {
        let target = StartupTarget {
            path: "/tmp/note.md".to_string(),
            is_dir: false,
        };
        assert_eq!(
            serde_json::to_string(&target).unwrap(),
            "{\"path\":\"/tmp/note.md\",\"is_dir\":false}"
        );
    }
}
