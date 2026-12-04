# ADR-0012: Native chrome, menus, and platform conventions

- Status: Accepted
- Date: 2026-12-04
- Related: `src-tauri/tauri.conf.json`, `DESIGN.md`

## Context

Custom title bars are difficult to make correct across macOS, Windows, and
Linux: traffic-light placement, drag regions, snap layouts, high contrast,
accessibility, and window state all differ. Fake controls look wrong and break
platform expectations.

## Decision

Use native window decorations and the native menu bar. The in-app header starts
below the OS chrome and contains the brand, breadcrumb, document title, and
compact actions. On macOS, use an overlay title bar only if the traffic lights
and drag region are verified; otherwise keep the native title bar.

Use native menus for File/Edit/View/Format/Window/Help, native file dialogs,
native spellcheck, and native context menus for text. Use styled menus only for
app-specific file actions.

## Consequences

- Less custom chrome code and fewer platform bugs.
- Menus become a discoverability surface and must match the shortcut map.
- Window state and menu plugins are required; test each platform.
- File associations and "Open with" become part of release quality.
- The design must look intentional without custom window controls.
