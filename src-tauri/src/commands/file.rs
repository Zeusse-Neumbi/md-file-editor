use crate::commands::AppState;
use crate::models::{FileEntry, FileState, PathKind};
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};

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

    path.parent()
        .filter(|parent| parent.is_dir())
        .ok_or_else(|| format!("Directory not found: {}", path.display()))?;

    Ok(())
}

/// Resolve the path a save would touch without following it at write time.
///
/// Existing targets are fully canonicalized, so a symlink that points outside the current
/// file or workspace is rejected before anything is written. Missing targets resolve their
/// parent and keep the final file name, which also normalizes `..` segments.
fn resolve_save_target(path: &Path) -> Result<PathBuf, String> {
    match fs::canonicalize(path) {
        Ok(canonical) => Ok(canonical),
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => {
            // A dangling symlink would make the write land at an unresolved location.
            if fs::symlink_metadata(path).is_ok() {
                return Err(format!(
                    "Cannot save through an unresolved symlink: {}",
                    path.display()
                ));
            }

            let parent = path
                .parent()
                .filter(|parent| !parent.as_os_str().is_empty())
                .ok_or_else(|| format!("Directory not found: {}", path.display()))?;
            let name = path
                .file_name()
                .ok_or_else(|| format!("Invalid path: {}", path.display()))?;
            let canonical_parent = fs::canonicalize(parent)
                .map_err(|_| format!("Directory not found: {}", path.display()))?;
            Ok(canonical_parent.join(name))
        }
        Err(error) => Err(error.to_string()),
    }
}

fn ensure_save_allowed(state: &AppState, target: &Path) -> Result<(), String> {
    let current = state.current_file()?;
    if current.as_deref() == Some(target) {
        return Ok(());
    }

    let workspace = state.workspace_root()?;
    if let Some(root) = workspace.as_deref()
        && target.starts_with(root)
    {
        return Ok(());
    }

    if current.is_none() && workspace.is_none() {
        return Err("No file is open".to_string());
    }

    Err(format!(
        "Refusing to write outside the current file or workspace: {}",
        target.display()
    ))
}

/// Write `content` to `path` atomically.
///
/// The content is written to a temporary file in the same directory, flushed, and renamed
/// over the target. A failed write never truncates the original file, and the temporary
/// file is removed on failure.
fn atomic_write(path: &Path, content: &[u8]) -> Result<(), String> {
    let parent = path
        .parent()
        .ok_or_else(|| format!("Invalid path: {}", path.display()))?;
    let permissions = fs::metadata(path)
        .ok()
        .map(|metadata| metadata.permissions());

    let mut temp = tempfile::Builder::new()
        .prefix(".md-editor-")
        .suffix(".tmp")
        .tempfile_in(parent)
        .map_err(|error| format!("Could not create temporary file: {error}"))?;

    temp.write_all(content)
        .map_err(|error| format!("Could not write file: {error}"))?;
    temp.as_file()
        .sync_all()
        .map_err(|error| format!("Could not flush file: {error}"))?;

    if let Some(permissions) = permissions {
        temp.as_file()
            .set_permissions(permissions)
            .map_err(|error| format!("Could not preserve permissions: {error}"))?;
    }

    temp.persist(path)
        .map_err(|error| format!("Could not replace file: {}", error.error))?;

    // Best effort: persist the rename itself. Some filesystems and platforms do not support
    // syncing a directory handle; the file content was already flushed before the rename.
    #[cfg(unix)]
    if let Ok(directory) = fs::File::open(parent) {
        let _ = directory.sync_all();
    }

    Ok(())
}

pub fn open_file_impl(state: &AppState, path: String) -> Result<FileState, String> {
    let requested = Path::new(&path);
    if !requested.exists() {
        return Err(format!("File not found: {path}"));
    }
    if !requested.is_file() {
        return Err(format!("Not a file: {path}"));
    }
    validate_markdown_path(requested)?;

    let canonical = fs::canonicalize(requested).map_err(|error| error.to_string())?;
    validate_markdown_path(&canonical)?;

    let metadata = fs::metadata(&canonical).map_err(|error| error.to_string())?;
    if metadata.len() > 5 * 1024 * 1024 {
        return Err("File too large (>5MB)".to_string());
    }
    let content = fs::read_to_string(&canonical).map_err(|error| {
        if error.kind() == std::io::ErrorKind::InvalidData {
            "Cannot open binary file".to_string()
        } else {
            error.to_string()
        }
    })?;

    state.set_current_file(canonical.clone())?;

    Ok(FileState {
        path: canonical.to_string_lossy().into_owned(),
        content,
        is_modified: false,
    })
}

pub fn save_file_impl(state: &AppState, path: String, content: String) -> Result<(), String> {
    let requested = Path::new(&path);
    validate_markdown_path(requested)?;

    let target = resolve_save_target(requested)?;
    validate_save_target(&target)?;
    ensure_save_allowed(state, &target)?;
    atomic_write(&target, content.as_bytes())
}

pub fn open_directory_impl(state: &AppState, path: String) -> Result<Vec<FileEntry>, String> {
    let requested = Path::new(&path);
    if !requested.is_dir() {
        return Err(format!("Not a directory: {path}"));
    }

    let root = fs::canonicalize(requested).map_err(|error| error.to_string())?;
    let mut entries = Vec::new();
    for entry in fs::read_dir(&root).map_err(|error| error.to_string())? {
        let entry = entry.map_err(|error| error.to_string())?;
        let file_type = entry.file_type().map_err(|error| error.to_string())?;
        let name = entry.file_name().to_string_lossy().to_string();
        let entry_path = entry.path();
        let entry_path_string = entry_path.to_string_lossy().to_string();
        let is_dir = file_type.is_dir();
        let is_markdown = !is_dir && is_markdown_path(&entry_path);
        entries.push(FileEntry {
            name,
            path: entry_path_string,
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

    state.set_workspace_root(root)?;
    Ok(entries)
}

#[tauri::command(async)]
pub fn open_file(state: tauri::State<'_, AppState>, path: String) -> Result<FileState, String> {
    open_file_impl(state.inner(), path)
}

#[tauri::command(async)]
pub fn save_file(
    state: tauri::State<'_, AppState>,
    path: String,
    content: String,
) -> Result<(), String> {
    save_file_impl(state.inner(), path, content)
}

#[tauri::command(async)]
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

#[tauri::command(async)]
pub fn open_directory(
    state: tauri::State<'_, AppState>,
    path: String,
) -> Result<Vec<FileEntry>, String> {
    open_directory_impl(state.inner(), path)
}

#[tauri::command(async)]
pub fn check_file_status(path: String) -> Result<(bool, u64), String> {
    let p = Path::new(&path);
    if !p.exists() {
        return Ok((false, 0));
    }
    let metadata = fs::metadata(p).map_err(|e| e.to_string())?;
    // Milliseconds, not seconds: an external write within the same second as
    // the last save must still be detected by the conflict guard.
    let mtime = metadata
        .modified()
        .map_err(|e| e.to_string())?
        .duration_since(std::time::UNIX_EPOCH)
        .map_err(|e| e.to_string())?
        .as_millis() as u64;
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

    fn opened_state(path: &str) -> AppState {
        let state = AppState::default();
        open_file_impl(&state, path.to_string()).unwrap();
        state
    }

    fn save_to_path(state: &AppState, path: &Path, content: &str) -> Result<(), String> {
        save_file_impl(
            state,
            path.to_string_lossy().to_string(),
            content.to_string(),
        )
    }

    fn temp_file_names(dir: &Path) -> Vec<String> {
        fs::read_dir(dir)
            .unwrap()
            .map(|entry| entry.unwrap().file_name().to_string_lossy().to_string())
            .filter(|name| name.starts_with(".md-editor-"))
            .collect()
    }

    #[test]
    fn test_open_file_success() {
        let dir = TempDir::new().unwrap();
        let path = create_temp_file(&dir, "test.md", "# Hello\nWorld");
        let canonical = fs::canonicalize(&path).unwrap();

        let file_state = open_file_impl(&AppState::default(), path.clone()).unwrap();

        assert_eq!(file_state.content, "# Hello\nWorld");
        assert!(!file_state.is_modified);
        assert_eq!(file_state.path, canonical.to_string_lossy());
    }

    #[test]
    fn test_open_file_records_canonical_current_file() {
        let dir = TempDir::new().unwrap();
        fs::create_dir(dir.path().join("sub")).unwrap();
        let path = create_temp_file(&dir, "note.md", "hello");
        let indirect = dir.path().join("sub").join("..").join("note.md");
        let state = AppState::default();

        open_file_impl(&state, indirect.to_string_lossy().to_string()).unwrap();

        assert_eq!(
            state.current_file().unwrap(),
            Some(fs::canonicalize(&path).unwrap())
        );
    }

    #[test]
    fn test_open_file_not_found() {
        let result = open_file_impl(&AppState::default(), "/nonexistent/file.md".to_string());
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("not found"));
    }

    #[test]
    fn test_open_file_too_large() {
        let dir = TempDir::new().unwrap();
        let path = dir.path().join("large.md");
        let large_content = "x".repeat(6 * 1024 * 1024); // 6MB
        fs::write(&path, &large_content).unwrap();
        let result = open_file_impl(&AppState::default(), path.to_string_lossy().to_string());
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("too large"));
    }

    #[test]
    fn test_open_file_binary() {
        let dir = TempDir::new().unwrap();
        let path = dir.path().join("binary.md");
        let bytes: Vec<u8> = vec![0xFF, 0xFE, 0x80, 0xC0]; // non-UTF-8 bytes
        fs::write(&path, &bytes).unwrap();
        let result = open_file_impl(&AppState::default(), path.to_string_lossy().to_string());
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("binary"));
    }

    #[test]
    fn test_open_file_rejects_non_markdown() {
        let dir = TempDir::new().unwrap();
        let path = create_temp_file(&dir, "notes.txt", "plain text");
        let result = open_file_impl(&AppState::default(), path);
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("Not a Markdown file"));
    }

    #[test]
    fn test_open_file_accepts_uppercase_extension() {
        let dir = TempDir::new().unwrap();
        let path = create_temp_file(&dir, "README.MD", "# Upper");
        let result = open_file_impl(&AppState::default(), path).unwrap();
        assert_eq!(result.content, "# Upper");
    }

    #[test]
    fn test_open_file_directory_error() {
        let dir = TempDir::new().unwrap();
        let result = open_file_impl(
            &AppState::default(),
            dir.path().to_string_lossy().to_string(),
        );
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("Not a file"));
    }

    #[test]
    fn test_open_file_empty() {
        let dir = TempDir::new().unwrap();
        let path = create_temp_file(&dir, "empty.md", "");
        let result = open_file_impl(&AppState::default(), path).unwrap();
        assert_eq!(result.content, "");
    }

    #[test]
    fn test_save_file_success() {
        let dir = TempDir::new().unwrap();
        let path = create_temp_file(&dir, "save_test.md", "old content");
        let state = opened_state(&path);

        save_to_path(&state, Path::new(&path), "new content").unwrap();

        assert_eq!(fs::read_to_string(&path).unwrap(), "new content");
        assert!(temp_file_names(dir.path()).is_empty());
    }

    #[test]
    fn test_save_file_new_workspace_file() {
        let dir = TempDir::new().unwrap();
        let state = AppState::default();
        open_directory_impl(&state, dir.path().to_string_lossy().to_string()).unwrap();

        let target = dir.path().join("new.md");
        save_to_path(&state, &target, "created").unwrap();

        assert_eq!(fs::read_to_string(&target).unwrap(), "created");
        assert!(temp_file_names(dir.path()).is_empty());
    }

    #[cfg(unix)]
    #[test]
    fn test_save_file_preserves_permissions() {
        use std::os::unix::fs::PermissionsExt;

        let dir = TempDir::new().unwrap();
        let path = create_temp_file(&dir, "permissions.md", "old");
        fs::set_permissions(&path, fs::Permissions::from_mode(0o600)).unwrap();
        let state = opened_state(&path);

        save_to_path(&state, Path::new(&path), "new").unwrap();

        let mode = fs::metadata(&path).unwrap().permissions().mode() & 0o777;
        assert_eq!(mode, 0o600);
        assert_eq!(fs::read_to_string(&path).unwrap(), "new");
    }

    #[cfg(unix)]
    #[test]
    fn test_save_file_failure_preserves_original_content() {
        use std::os::unix::fs::PermissionsExt;

        let dir = TempDir::new().unwrap();
        let path = create_temp_file(&dir, "readonly.md", "original");
        let state = opened_state(&path);
        let original_mode = fs::metadata(dir.path()).unwrap().permissions().mode() & 0o777;

        fs::set_permissions(dir.path(), fs::Permissions::from_mode(0o555)).unwrap();

        // Root (and some CI sandboxes) can write to a read-only directory; skip in that case.
        let probe = dir.path().join("probe");
        if fs::File::create(&probe).is_ok() {
            let _ = fs::remove_file(&probe);
            fs::set_permissions(dir.path(), fs::Permissions::from_mode(original_mode)).unwrap();
            return;
        }

        let result = save_to_path(&state, Path::new(&path), "changed");
        fs::set_permissions(dir.path(), fs::Permissions::from_mode(original_mode)).unwrap();

        assert!(result.is_err());
        assert_eq!(fs::read_to_string(&path).unwrap(), "original");
        assert!(temp_file_names(dir.path()).is_empty());
    }

    #[test]
    fn test_atomic_write_cleans_temp_file_on_rename_failure() {
        let dir = TempDir::new().unwrap();
        let target = dir.path().join("target.md");
        fs::create_dir(&target).unwrap();

        assert!(atomic_write(&target, b"content").is_err());

        assert!(target.is_dir());
        assert!(temp_file_names(dir.path()).is_empty());
    }

    #[test]
    fn test_save_file_without_open_file_rejected() {
        let dir = TempDir::new().unwrap();
        let target = dir.path().join("note.md");
        let state = AppState::default();

        let error = save_to_path(&state, &target, "content").unwrap_err();

        assert!(error.contains("No file is open"));
        assert!(!target.exists());
    }

    #[test]
    fn test_save_file_outside_current_and_workspace_rejected() {
        let current_dir = TempDir::new().unwrap();
        let other_dir = TempDir::new().unwrap();
        let current = create_temp_file(&current_dir, "current.md", "current");
        let state = opened_state(&current);
        let target = other_dir.path().join("elsewhere.md");

        let error = save_to_path(&state, &target, "bad").unwrap_err();

        assert!(error.contains("Refusing to write"));
        assert!(!target.exists());
        assert_eq!(fs::read_to_string(&current).unwrap(), "current");
    }

    #[test]
    fn test_save_file_outside_workspace_rejected() {
        let workspace = TempDir::new().unwrap();
        let other_dir = TempDir::new().unwrap();
        let state = AppState::default();
        open_directory_impl(&state, workspace.path().to_string_lossy().to_string()).unwrap();
        let target = other_dir.path().join("elsewhere.md");

        let error = save_to_path(&state, &target, "bad").unwrap_err();

        assert!(error.contains("Refusing to write"));
        assert!(!target.exists());
    }

    #[cfg(unix)]
    #[test]
    fn test_save_file_rejects_symlink_escape() {
        use std::os::unix::fs::symlink;

        let workspace = TempDir::new().unwrap();
        let outside = TempDir::new().unwrap();
        let outside_file = outside.path().join("secret.md");
        fs::write(&outside_file, "secret").unwrap();
        let link = workspace.path().join("link.md");
        symlink(&outside_file, &link).unwrap();

        let state = AppState::default();
        open_directory_impl(&state, workspace.path().to_string_lossy().to_string()).unwrap();

        let error = save_to_path(&state, &link, "overwritten").unwrap_err();

        assert!(error.contains("Refusing to write"));
        assert_eq!(fs::read_to_string(&outside_file).unwrap(), "secret");
    }

    #[cfg(unix)]
    #[test]
    fn test_save_file_rejects_dangling_symlink() {
        use std::os::unix::fs::symlink;

        let workspace = TempDir::new().unwrap();
        let outside = TempDir::new().unwrap();
        let missing_target = outside.path().join("missing.md");
        let link = workspace.path().join("dangling.md");
        symlink(&missing_target, &link).unwrap();

        let state = AppState::default();
        open_directory_impl(&state, workspace.path().to_string_lossy().to_string()).unwrap();

        let error = save_to_path(&state, &link, "content").unwrap_err();

        assert!(error.contains("unresolved symlink"));
        assert!(!missing_target.exists());
    }

    #[test]
    fn test_save_file_canonical_dot_segments_inside_workspace() {
        let dir = TempDir::new().unwrap();
        fs::create_dir(dir.path().join("sub")).unwrap();
        let state = AppState::default();
        open_directory_impl(&state, dir.path().to_string_lossy().to_string()).unwrap();
        let target = dir.path().join("sub").join("..").join("note.md");

        save_to_path(&state, &target, "content").unwrap();

        assert_eq!(
            fs::read_to_string(dir.path().join("note.md")).unwrap(),
            "content"
        );
    }

    #[test]
    fn test_save_file_canonical_dot_segments_cannot_escape_workspace() {
        let outer = TempDir::new().unwrap();
        let workspace = outer.path().join("workspace");
        fs::create_dir(&workspace).unwrap();
        let state = AppState::default();
        open_directory_impl(&state, workspace.to_string_lossy().to_string()).unwrap();
        let target = workspace.join("..").join("escape.md");

        let error = save_to_path(&state, &target, "content").unwrap_err();

        assert!(error.contains("Refusing to write"));
        assert!(!outer.path().join("escape.md").exists());
    }

    #[test]
    fn test_save_file_rejects_non_markdown() {
        let dir = TempDir::new().unwrap();
        let path = dir.path().join("notes.txt");
        let result = save_to_path(&AppState::default(), &path, "content");
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("Not a Markdown file"));
        assert!(!path.exists());
    }

    #[test]
    fn test_save_file_missing_parent() {
        let dir = TempDir::new().unwrap();
        let path = dir.path().join("missing").join("note.md");
        let result = save_to_path(&AppState::default(), &path, "content");
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("Directory not found"));
    }

    #[test]
    fn test_save_file_rejects_directory_target() {
        let dir = TempDir::new().unwrap();
        let path = dir.path().join("folder.md");
        fs::create_dir(&path).unwrap();
        let result = save_to_path(&AppState::default(), &path, "content");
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

        let result = open_directory_impl(
            &AppState::default(),
            dir.path().to_string_lossy().to_string(),
        );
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
    fn test_open_directory_marks_uppercase_and_markdown_extensions() {
        let dir = TempDir::new().unwrap();
        fs::write(dir.path().join("README.MD"), "").unwrap();
        fs::write(dir.path().join("NOTES.Markdown"), "").unwrap();
        fs::write(dir.path().join("guide.markdown"), "").unwrap();
        fs::write(dir.path().join("plain.txt"), "").unwrap();

        let entries = open_directory_impl(
            &AppState::default(),
            dir.path().to_string_lossy().to_string(),
        )
        .unwrap();

        let markdown: Vec<_> = entries
            .iter()
            .filter(|entry| entry.is_markdown)
            .map(|entry| entry.name.as_str())
            .collect();
        assert_eq!(
            markdown,
            vec!["NOTES.Markdown", "README.MD", "guide.markdown"]
        );
        assert!(
            !entries
                .iter()
                .find(|entry| entry.name == "plain.txt")
                .unwrap()
                .is_markdown
        );
    }

    #[test]
    fn test_open_directory_with_only_non_markdown_files() {
        let dir = TempDir::new().unwrap();
        fs::write(dir.path().join("notes.txt"), "").unwrap();
        fs::write(dir.path().join("image.png"), "").unwrap();
        fs::create_dir(dir.path().join("assets")).unwrap();

        let entries = open_directory_impl(
            &AppState::default(),
            dir.path().to_string_lossy().to_string(),
        )
        .unwrap();

        assert_eq!(entries.len(), 3);
        assert!(entries[0].is_dir);
        assert_eq!(entries[0].name, "assets");
        assert!(
            entries
                .iter()
                .filter(|entry| !entry.is_dir)
                .all(|entry| !entry.is_markdown)
        );
    }

    #[test]
    fn test_open_directory_not_found() {
        let result = open_directory_impl(&AppState::default(), "/nonexistent".to_string());
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("Not a directory"));
    }

    #[test]
    fn test_open_directory_file_path() {
        let dir = TempDir::new().unwrap();
        let path = create_temp_file(&dir, "file.md", "");
        let result = open_directory_impl(&AppState::default(), path);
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
