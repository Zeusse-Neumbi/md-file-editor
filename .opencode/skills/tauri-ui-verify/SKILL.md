---
name: Verify Tauri UI
description: Use when validating a UI change in the running MD Editor desktop app, taking screenshots, inspecting the DOM or console, or debugging the Tauri IPC bridge.
---

# Verify a UI flow with Tauri MCP

Use the real desktop app for behavior that depends on Tauri: native dialogs, filesystem commands,
window close, and WebKit rendering. Use browser-mode E2E for deterministic renderer tests.

## 1. Start the app with a fixture

```bash
MD_EDITOR_OPEN_PATH=$PWD/test/fixtures/workspace npm run dev:agent
```

`MD_EDITOR_OPEN_PATH` opens a file or folder on launch. It is debug-only. Use an absolute path
(or `$PWD/...`); the app process runs from `src-tauri`. If it is not set, the app starts empty and
native dialogs cannot be driven by the webview.

## 2. Connect

Use the `tauri` MCP tools:

1. `driver_session` with `action: "start"`.
2. `driver_session` with `action: "status"` to confirm the app is connected.
3. `ipc_get_backend_state` to verify the app name and version.

The bridge listens on `127.0.0.1:9223` and only exists in debug builds.

## 3. Inspect and drive

- `webview_dom_snapshot` — accessibility tree with stable refs.
- `webview_find_element` — CSS, XPath, text, or ref.
- `webview_interact` — click, double-click, focus, scroll, swipe.
- `webview_keyboard` — type text or send keys.
- `webview_wait_for` — wait for an element, text, or IPC event.
- `webview_screenshot` — capture evidence.
- `read_logs` — console, Android, iOS, or system logs.
- `ipc_monitor` then `ipc_get_captured` — inspect command names and arguments.
- `manage_window` — list or resize windows.

Prefer roles, labels, and `data-testid` values:

- `[data-testid="titlebar"]`
- `[data-testid="markdown-editor"]`
- `[data-testid="markdown-preview"]`
- `[data-testid="sidebar"]`
- `[data-testid="toast"]`
- `[data-testid="save-status"]`

## 4. Escape hatches

`window.__MD_EDITOR__` is available in development builds:

```js
window.__MD_EDITOR__.getState();
await window.__MD_EDITOR__.getState().openFile("/tmp/example.md");
await window.__MD_EDITOR__.getState().openDirectory("test/fixtures/workspace");
```

Use `webview_execute_js` for these calls. This is for setup and debugging, not a substitute for
asserting the real UI flow.

`ipc_execute_command` can invoke app commands in current bridge versions, but plugin commands and
capability rules may differ. Prefer driving the UI, or use `webview_execute_js` when you need to
call a store action. The browser-mode E2E suite mocks IPC at the same boundary.

## 5. Report

- What you launched.
- The steps you drove.
- The screenshot path or attachment.
- Console errors (or "none").
- The IPC calls that mattered.
- Any behavior that could not be verified.

## Cleanup

Stop the session with `driver_session` `action: "stop"` and close the app. Do not leave the bridge
running.
