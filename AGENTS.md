# AGENTS.md

MD Editor is a Tauri 2 desktop Markdown editor. The frontend is React 19 + TypeScript + Vite;
the backend is Rust. Filesystem access lives in Rust, and the frontend talks to it through a
small typed IPC layer.

Read `docs/ARCHITECTURE.md` before non-trivial changes. Use the closest source of truth below;
do not infer product behavior from the current implementation alone.

## Commands

| Task | Command |
| --- | --- |
| Install dependencies | `npm ci` |
| Browser-only dev server | `npm run dev` |
| Desktop app | `npm run dev:desktop` |
| Desktop app with MCP bridge | `npm run dev:agent` |
| Frontend checks | `npm run check:js` |
| Rust checks | `npm run check:rust` |
| Full verification | `npm run verify` |
| One Vitest file | `npx vitest run src/__tests__/store.test.ts` |
| One Vitest test | `npx vitest run src/__tests__/store.test.ts -t "name"` |
| Browser E2E | `npm run test:e2e` |
| Format everything | `npm run format` |

`npm run verify` is the required check. Run `npm run test:e2e` too when a change affects the
renderer or a user flow. CI runs both.

## Invariants

- **Filesystem access stays in Rust.** Components must not read or write files directly.
  Call `src/lib/ipc.ts`; never call `invoke` from a component.
- **Every Tauri command is registered and wrapped.** A command must appear in
  `src-tauri/src/lib.rs` and have a wrapper in `src/lib/ipc.ts`.
  `npm run check:ipc` enforces this.
- **Markdown is untrusted.** Render through `src/lib/markdown.ts`
  (`marked` -> DOMPurify). Never bypass the sanitizer or render raw file HTML.
- **Versions move together.** `package.json`, `src-tauri/tauri.conf.json`, and
  `src-tauri/Cargo.toml` must match. `npm run check:versions` enforces this.
- **The MCP bridge is development-only.** It is bound to localhost and registered only
  in debug builds. Never expose it in a release build.
- **No network calls.** The app is local-first and offline.
- **Autosave is a 1.5-second debounce; preview is a 200 ms debounce.** Do not turn either
  into a per-keystroke write/render.
- **No new product scope without a spec.** Update `docs/PRODUCT.md` first; do not invent
  multi-tab, recursive tree, search, or Git features.

## Where to look

| Question | Document |
| --- | --- |
| How do the pieces fit together? | `docs/ARCHITECTURE.md` |
| What should the app do? | `docs/PRODUCT.md` |
| How do I test or drive the UI? | `docs/TESTING.md` |
| What are the security boundaries? | `docs/SECURITY_MODEL.md` |
| Why was this built this way? | `docs/DECISIONS.md` |
| How do I cut a release? | `docs/RELEASING.md` |

Source layout:

- `src/components/` — React UI
- `src/stores/` — Zustand state and actions
- `src/lib/ipc.ts` — the only frontend IPC surface
- `src/lib/markdown.ts` — Markdown rendering and sanitization
- `src-tauri/src/commands/` — Rust command implementations
- `src-tauri/src/models.rs` — serialized IPC models
- `test/fixtures/workspace/` — known workspace for manual and E2E testing

## Workflow for a change

1. Read the relevant doc and the existing tests.
2. Write or update the lowest-level test first (Rust command test, store test, or component test).
3. Make the smallest change that satisfies the behavior.
4. Run a focused test, then `npm run verify`.
5. For UI changes, drive the real app with the Tauri MCP tools (see `docs/TESTING.md`) and
   attach a screenshot.
6. For anything touching IPC or security, run the `reviewer` subagent (`/review`).
7. Report the exact commands run and their results. Never claim success without output.

## Definition of done

- `npm run verify` passes; UI changes also pass `npm run test:e2e`.
- New behavior has tests at the lowest appropriate layer.
- `docs/PRODUCT.md` is updated when behavior changes.
- `docs/ARCHITECTURE.md` is updated when the IPC contract or module boundaries change.
- No new warnings, no hand-edited lockfiles, no build output committed.
- UI changes include a screenshot or a clear description of the verified flow.

## Tooling

- **Context7 MCP** is configured for current library documentation. Use it for Tauri, React,
  Rust, and plugin API questions instead of relying on memory.
- **Tauri MCP** drives the running desktop app: screenshots, DOM snapshots, clicks, typing,
  console logs, and IPC monitoring. Start it with `npm run dev:agent`; that command merges
  `src-tauri/tauri.agent.conf.json`, which enables `withGlobalTauri` for the bridge only.
- **browse MCP** is for the browser-only Vite frontend. It cannot exercise Tauri commands.
- **`MD_EDITOR_OPEN_PATH`** is a debug-only startup path for deterministic automation.
  Pass an absolute path (for example `$PWD/test/fixtures/workspace`) when starting
  `npm run dev:agent`; the app process runs from `src-tauri`.
- **`window.__MD_EDITOR__`** is exposed in development builds only. Use it from MCP
  `webview_execute_js` to inspect or set up state when clicking the UI is impractical.

## Skills

- **Never write or edit a skill in this repository.** Do not create `SKILL.md` files.
- Skills come from trusted upstream sources and are recorded in `skills-lock.json`. The current
  set is installed from `rewrite-rs/skills` (BSD-3-Clause) into `.agents/skills/`.
- Add or update skills only with `npx skills add <source>` / `npx skills update`, after reviewing
  the upstream `SKILL.md` and scripts. If no trusted skill fits, ask the user.

## Common pitfalls

- Native file dialogs are OS-level and cannot be driven by webview automation. Use
  `MD_EDITOR_OPEN_PATH` or mock the dialog in browser-mode E2E.
- `ipc_execute_command` can invoke app commands in current bridge versions, but plugin commands
  and capability behavior vary. Prefer `webview_execute_js` for store actions or browser-mode
  IPC mocks for deterministic assertions.
- Tauri command arguments use camelCase from JavaScript and snake_case in Rust. Serde
  model fields stay snake_case on the wire and in `src/lib/ipc.ts`.
- `Result<T, String>` becomes a rejected promise with a string. Preserve the
  `typeof err === "string"` fallback pattern.
- CodeMirror owns its document. External content is synced by the effect in
  `src/components/Editor.tsx`; do not re-create the editor on every keystroke.
