---
description: Validate a UI flow in the running desktop app
---

Load the `tauri-ui-verify` skill. Start the app with a fixture:

```bash
MD_EDITOR_OPEN_PATH=$PWD/test/fixtures/workspace npm run dev:agent
```

Drive the requested flow with the `tauri` MCP tools, capture a screenshot, read the console,
and report what you observed. Do not edit files while the app is running if a restart is needed
to observe the change.
