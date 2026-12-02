use crate::models::{FileEntry, FileState, PathKind};
use std::fs;
use std::path::Path;

fn is_markdown_path(path: &Path) -> bool {
    path.extension()
        .and_then(|extension| extension.to_str())
        .is_some_and(|extension| {
            matches!(extension.to_ascii_lowercase().as_str(), "md" | "markdown")
        })
}

fn validate_markdown_path(path: &Path) -> Result<(), String> {
    if is_markdown_path(path) {
        Ok(())
    } else {
        Err(format!("Not a Markdown file: {}", path.display()))
    }
}

fn validate_save_target(path: &Path) -> Result<(), String> {
    validate_markdown_path(path)?;

    if path.is_dir() {
        return Err(format!("Not a file: {}", path.display()));
    }

    let parent = path
        .parent()
        .filter(|parent| parent.is_dir())
        .ok_or_else(|| format!("Directory not found: {}", path.display()))?;

    if parent.as_os_str().is_empty() {
        return Err(format!("Invalid path: {}", path.display()));
    }

    Ok(())
}

#[tauri::command]
pub fn open_file(path: String) -> Result<FileState, String> {
    let p = Path::new(&path);
    if !p.exists() {
        return Err(format!("File not found: {}", path));
    }
    if !p.is_file() {
        return Err(format!("Not a file: {}", path));
    }
    validate_markdown_path(p)?;
    let metadata = fs::metadata(p).map_err(|e| e.to_string())?;
    if metadata.len() > 5 * 1024 * 1024 {
        return Err("File too large (>5MB)".to_string());
    }
    let content = fs::read_to_string(p).map_err(|e| {
        if e.kind() == std::io::ErrorKind::InvalidData {
            "Cannot open binary file".to_string()
        } else {
            e.to_string()
        }
    })?;
    Ok(FileState {
        path,
        content,
        is_modified: false,
    })
}

#[tauri::command]
pub fn save_file(path: String, content: String) -> Result<(), String> {
    let p = Path::new(&path);
    validate_save_target(p)?;
    fs::write(p, &content).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_path_kind(path: String) -> PathKind {
    let p = Path::new(&path);
    if p.is_dir() {
        PathKind::Directory
    } else if p.is_file() {
        PathKind::File
    } else {
        PathKind::Missing
    }
}

#[tauri::command]
pub fn open_directory(path: String) -> Result<Vec<FileEntry>, String> {
    let p = Path::new(&path);
    if !p.is_dir() {
        return Err(format!("Not a directory: {}", path));
    }
    let mut entries = Vec::new();
    for entry in fs::read_dir(p).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        let file_type = entry.file_type().map_err(|e| e.to_string())?;
        let name = entry.file_name().to_string_lossy().to_string();
        let entry_path = entry.path();
        let path = entry_path.to_string_lossy().to_string();
        let is_dir = file_type.is_dir();
        let is_markdown = !is_dir && is_markdown_path(&entry_path);
        entries.push(FileEntry {
            name,
            path,
            is_dir,
            is_markdown,
        });
    }
    entries.sort_by(|a, b| {
        if a.is_dir != b.is_dir {
            b.is_dir.cmp(&a.is_dir) // directories first
        } else {
            a.name.cmp(&b.name)
        }
    });
    Ok(entries)
}

#[tauri::command]
pub fn check_file_status(path: String) -> Result<(bool, u64), String> {
    let p = Path::new(&path);
    if !p.exists() {
        return Ok((false, 0));
    }
    let metadata = fs::metadata(p).map_err(|e| e.to_string())?;
    let mtime = metadata
        .modified()
        .map_err(|e| e.to_string())?
        .duration_since(std::time::UNIX_EPOCH)
        .map_err(|e| e.to_string())?
        .as_secs();
    Ok((true, mtime))
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::TempDir;

    fn create_temp_file(dir: &TempDir, name: &str, content: &str) -> String {
        let path = dir.path().join(name);
        fs::write(&path, content).unwrap();
        path.to_string_lossy().to_string()
    }

    #[test]
    fn test_open_file_success() {
        let dir = TempDir::new().unwrap();
        let path = create_temp_file(&dir, "test.md", "# Hello\nWorld");
        let result = open_file(path.clone());
        assert!(result.is_ok());
        let state = result.unwrap();
        assert_eq!(state.content, "# Hello\nWorld");
        assert!(!state.is_modified);
        assert_eq!(state.path, path);
    }

    #[test]
    fn test_open_file_not_found() {
        let result = open_file("/nonexistent/file.md".to_string());
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("not found"));
    }

    #[test]
    fn test_open_file_too_large() {
        let dir = TempDir::new().unwrap();
        let path = dir.path().join("large.md");
        let large_content = "x".repeat(6 * 1024 * 1024); // 6MB
        fs::write(&path, &large_content).unwrap();
        let result = open_file(path.to_string_lossy().to_string());
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("too large"));
    }

    #[test]
    fn test_open_file_binary() {
        let dir = TempDir::new().unwrap();
        let path = dir.path().join("binary.md");
        let bytes: Vec<u8> = vec![0xFF, 0xFE, 0x80, 0xC0]; // non-UTF-8 bytes
        fs::write(&path, &bytes).unwrap();
        let result = open_file(path.to_string_lossy().to_string());
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("binary"));
    }

    #[test]
    fn test_open_file_rejects_non_markdown() {
        let dir = TempDir::new().unwrap();
        let path = create_temp_file(&dir, "notes.txt", "plain text");
        let result = open_file(path);
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("Not a Markdown file"));
    }

    #[test]
    fn test_open_file_accepts_uppercase_extension() {
        let dir = TempDir::new().unwrap();
        let path = create_temp_file(&dir, "README.MD", "# Upper");
        let result = open_file(path).unwrap();
        assert_eq!(result.content, "# Upper");
    }

    #[test]
    fn test_open_file_directory_error() {
        let dir = TempDir::new().unwrap();
        let result = open_file(dir.path().to_string_lossy().to_string());
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("Not a file"));
    }

    #[test]
    fn test_open_file_empty() {
        let dir = TempDir::new().unwrap();
        let path = create_temp_file(&dir, "empty.md", "");
        let result = open_file(path).unwrap();
        assert_eq!(result.content, "");
    }

    #[test]
    fn test_save_file_success() {
        let dir = TempDir::new().unwrap();
        let path = dir.path().join("save_test.md");
        let path_str = path.to_string_lossy().to_string();
        let result = save_file(path_str.clone(), "new content".to_string());
        assert!(result.is_ok());
        let saved = fs::read_to_string(&path).unwrap();
        assert_eq!(saved, "new content");
    }

    #[test]
    fn test_save_file_permission_denied() {
        let result = save_file("/root/test.md".to_string(), "content".to_string());
        assert!(result.is_err());
    }

    #[test]
    fn test_save_file_rejects_non_markdown() {
        let dir = TempDir::new().unwrap();
        let path = dir.path().join("notes.txt");
        let result = save_file(path.to_string_lossy().to_string(), "content".to_string());
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("Not a Markdown file"));
        assert!(!path.exists());
    }

    #[test]
    fn test_save_file_missing_parent() {
        let dir = TempDir::new().unwrap();
        let path = dir.path().join("missing").join("note.md");
        let result = save_file(path.to_string_lossy().to_string(), "content".to_string());
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("Directory not found"));
    }

    #[test]
    fn test_save_file_rejects_directory_target() {
        let dir = TempDir::new().unwrap();
        let path = dir.path().join("folder.md");
        fs::create_dir(&path).unwrap();
        let result = save_file(path.to_string_lossy().to_string(), "content".to_string());
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("Not a file"));
    }

    #[test]
    fn test_get_path_kind() {
        let dir = TempDir::new().unwrap();
        let file = create_temp_file(&dir, "note.md", "hello");

        assert_eq!(get_path_kind(file), PathKind::File);
        assert_eq!(
            get_path_kind(dir.path().to_string_lossy().to_string()),
            PathKind::Directory
        );
        assert_eq!(
            get_path_kind("/definitely/not/here".to_string()),
            PathKind::Missing
        );
    }

    #[test]
    fn test_path_kind_serializes_lowercase() {
        assert_eq!(serde_json::to_string(&PathKind::File).unwrap(), "\"file\"");
        assert_eq!(
            serde_json::to_string(&PathKind::Directory).unwrap(),
            "\"directory\""
        );
        assert_eq!(
            serde_json::to_string(&PathKind::Missing).unwrap(),
            "\"missing\""
        );
    }

    #[test]
    fn test_open_directory_success() {
        let dir = TempDir::new().unwrap();
        fs::write(dir.path().join("a.md"), "").unwrap();
        fs::write(dir.path().join("b.markdown"), "").unwrap();
        fs::create_dir(dir.path().join("subdir")).unwrap();
        fs::write(dir.path().join("subdir").join("c.md"), "").unwrap();

        let result = open_directory(dir.path().to_string_lossy().to_string());
        assert!(result.is_ok());
        let entries = result.unwrap();
        // subdir (directory) should be first, then files sorted
        assert_eq!(entries.len(), 3);
        assert!(entries[0].is_dir);
        assert_eq!(entries[0].name, "subdir");
        assert!(!entries[1].is_dir);
        assert_eq!(entries[1].name, "a.md");
        assert!(entries[1].is_markdown);
        assert_eq!(entries[2].name, "b.markdown");
        assert!(entries[2].is_markdown);
    }

    #[test]
    fn test_open_directory_not_found() {
        let result = open_directory("/nonexistent".to_string());
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("Not a directory"));
    }

    #[test]
    fn test_open_directory_file_path() {
        let dir = TempDir::new().unwrap();
        let path = create_temp_file(&dir, "file.md", "");
        let result = open_directory(path);
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("Not a directory"));
    }

    #[test]
    fn test_check_file_status_exists() {
        let dir = TempDir::new().unwrap();
        let path = create_temp_file(&dir, "test.md", "hello");
        let result = check_file_status(path);
        assert!(result.is_ok());
        let (exists, mtime) = result.unwrap();
        assert!(exists);
        assert!(mtime > 0);
    }

    #[test]
    fn test_check_file_status_not_found() {
        let result = check_file_status("/nonexistent.md".to_string());
        assert!(result.is_ok());
        let (exists, mtime) = result.unwrap();
        assert!(!exists);
        assert_eq!(mtime, 0);
    }
}
