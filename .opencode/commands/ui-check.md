---
description: Validate a UI flow in the running desktop app
---

Start the app with a fixture:

```bash
MD_EDITOR_OPEN_PATH=$PWD/test/fixtures/workspace npm run dev:agent
```

Use the `tauri` MCP tools:

1. `driver_session` with `action: "start"`.
2. `webview_dom_snapshot` to inspect the accessibility tree and get refs.
3. `webview_interact`, `webview_keyboard`, and `webview_wait_for` to drive the flow.
4. `webview_screenshot` to capture evidence.
5. `read_logs` to inspect console errors and `ipc_monitor` for command traffic.

Drive the requested flow, capture a screenshot, and report what you observed. Do not edit files
while the app is running if a restart is needed to observe the change.
