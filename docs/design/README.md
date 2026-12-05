# Design references

These are the visual references for the OpenDesign contract in
[`../../DESIGN.md`](../../DESIGN.md). They are design artifacts, not production
code. The React implementation is the source of truth for behavior.

## Prototype

Open [`../../design/prototype/index.html`](../../design/prototype/index.html) in
a browser. It is self-contained and demonstrates:

- the workspace shell (header, tabs, sidebar, editor, preview, inspector, status bar)
- Welcome
- command palette
- settings
- outline and document info
- Write / Split / Read modes
- focus mode
- Paper and Graphite themes
- keyboard shortcuts (`Ctrl/Cmd+Shift+P`, `Ctrl/Cmd+,`, `Ctrl/Cmd+1/2/3`, `F8`)

The prototype uses the same semantic tokens as `src/styles/tokens.css`.

## Screenshots

| File | State |
| --- | --- |
| `screenshots/prototype-workspace-light.png` | Workspace, Paper, 1440×900 |
| `screenshots/prototype-workspace-dark.png` | Workspace, Graphite, 1440×900 |
| `screenshots/prototype-welcome.png` | Welcome, Paper |
| `screenshots/prototype-command-palette.png` | Command palette, Paper |
| `screenshots/prototype-settings.png` | Settings / Appearance, Paper |
| `screenshots/prototype-focus-mode.png` | Focus mode, Paper |
| `screenshots/prototype-write-mode.png` | Write mode, Paper |
| `screenshots/prototype-narrow.png` | 1024×768 narrow layout |
| `screenshots/app-welcome-light.png` | Actual app, Welcome, Paper |
| `screenshots/app-welcome-dark.png` | Actual app, Welcome, Graphite |
| `screenshots/app-workspace-light.png` | Actual app, workspace, Paper |
| `screenshots/app-workspace-dark.png` | Actual app, workspace, Graphite |

## Capturing

The reference captures were made with `agent-browser` at 1440×900:

```bash
agent-browser set viewport 1440 900 1
agent-browser open "file://$PWD/design/prototype/index.html"
agent-browser screenshot docs/design/screenshots/prototype-workspace-light.png
agent-browser click "#themeToggle"
agent-browser screenshot docs/design/screenshots/prototype-workspace-dark.png
```

When the design changes, update `DESIGN.md`, the prototype, and the affected
screenshots in the same change. Review the images at full size before merging;
a passing test suite does not prove visual quality.
