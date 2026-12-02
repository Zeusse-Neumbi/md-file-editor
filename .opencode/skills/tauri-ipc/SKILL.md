---
name: Tauri IPC changes
description: Use when adding, changing, or debugging a Tauri command, the Rust/TypeScript IPC surface, or the serialized models in this repo.
---

# Add or change a Tauri command

This repository keeps the Rust command registry and the TypeScript IPC wrappers in sync manually.
Follow every step; `npm run check:ipc` will fail if you forget a wrapper or registration.

## Checklist

1. **Model** — add or update the serialized shape in `src-tauri/src/models.rs`.
   - Derive `Serialize` for return values and `Deserialize` when the frontend sends it.
   - Keep field names snake_case; they are mirrored in `src/lib/ipc.ts`.
   - Use an enum with `#[serde(rename_all = "lowercase")]` for string unions.

2. **Command** — implement it in `src-tauri/src/commands/file.rs` or `app.rs`.
   - Validate paths and extensions in Rust. The webview is untrusted.
   - Return `Result<T, String>` for fallible operations.
   - Keep the implementation small and testable.

3. **Register** — add the command to `tauri::generate_handler!` in `src-tauri/src/lib.rs`.

4. **Tests** — add Rust tests beside the command.
   - Use `tempfile::TempDir` for file operations.
   - Cover success, missing path, wrong type, wrong extension, and permission errors.
   - Extract pure helpers when environment variables or globals would make tests flaky.

5. **TypeScript** — update `src/lib/ipc.ts`.
   - Add or update the interface.
   - Add a wrapper that calls `invoke` with the exact command name.
   - Components never call `invoke` directly.

6. **State/UI** — wire the wrapper through `src/stores/useEditorStore.ts` and the component.
   - Preserve the `typeof err === "string"` fallback.
   - Show errors through `showToast`, not `alert`.

7. **Contract and verification**

```bash
npm run check:ipc
npm run check:versions
npm run verify
```

## Common mistakes

- Forgetting `src-tauri/src/lib.rs` or `src/lib/ipc.ts`.
- Renaming a command on one side only.
- Using camelCase in the serialized model; Tauri command *arguments* are camelCase from JS, but
  serde fields stay snake_case.
- Adding a general-purpose read/write command instead of a validated domain command.
- Writing files outside the intended Markdown allowlist.
- Adding a capability permission without checking whether the command needs it.
- Testing only the TypeScript mock and not the Rust command.

## Capabilities

Plugin commands need a permission in `src-tauri/capabilities/default.json`. App commands are
allowed by default for the app webview, so validation must be in Rust. See
`docs/SECURITY_MODEL.md`.
