# AGENTS.md

MD Editor is a Tauri 2 desktop Markdown workspace. The frontend is React 19 +
TypeScript + Vite; the backend is Rust. Filesystem access lives in Rust, and the
frontend talks to it through a small typed IPC layer.

Read `docs/ARCHITECTURE.md` before non-trivial changes, `docs/UX.md` before UI
changes, and `DESIGN.md` before touching visual tokens or components. Use the
closest source of truth below; do not infer product behavior from the current
implementation alone.

## Branching (non-negotiable)

- **Never work on `main`.** `main` is protected and read-only for direct work.
- Before any change, create a feature branch or worktree:
  `git switch -c feat/short-description` or `git worktree add ../md-editor-<name> -b feat/<name>`.
- Never commit directly to `main`. The local `.githooks/pre-commit` and
  `.githooks/pre-push` guards block it; the GitHub ruleset is the remote guard.
- Open a pull request into `main`. Do not bypass the ruleset, force-push, or
  delete `main`.
- If you find yourself on `main` with changes, move them to a branch before
  committing: `git switch -c feat/...` (uncommitted changes follow).
- Hooks are installed with `npm ci` via the `prepare` script, or manually with
  `git config core.hooksPath .githooks`.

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

`npm run verify` is the required check. Run `npm run test:e2e` too when a change
affects the renderer or a user flow. CI runs both.

## Invariants

- **Filesystem access stays in Rust.** Components must not read or write files
  directly. Call `src/lib/ipc.ts`; never call `invoke` from a component.
- **Every Tauri command is registered and wrapped.** A command must appear in
  `src-tauri/src/lib.rs` and have a wrapper in `src/lib/ipc.ts`.
  `npm run check:ipc` enforces this.
- **Markdown is untrusted.** Render through `src/lib/markdown.ts` (currently
  `marked` -> DOMPurify). Never bypass the sanitizer or render raw file HTML.
  Math, Mermaid, callouts, task checkboxes, and every new renderer extend the
  allowlist and its tests in the same change.
- **Versions move together.** `package.json`, `src-tauri/tauri.conf.json`, and
  `src-tauri/Cargo.toml` must match. `npm run check:versions` enforces this.
- **The MCP bridge is development-only.** It is bound to localhost and registered
  only in debug builds. Never expose it in a release build.
- **No network calls by default.** The app is local-first and offline. The only
  planned exception is an opt-in, signed update check, documented in ADR-0019.
- **Autosave is a 1.5-second debounce; preview is a 200 ms debounce.** Do not
  turn either into a per-keystroke write/render.
- **No new product scope without a spec.** Update `docs/PRODUCT.md` and
  `docs/FEATURES.md` first. Tabs, recursive trees, search, watcher, export, and
  Git are specified in the roadmap; do not invent a different behavior.
- **Use semantic design tokens only.** Components may not use raw hex colors or
  Tailwind palette classes (`gray-*`, `white`, `black`). Use `bg-canvas`,
  `text-secondary`, `border-subtle`, `bg-accent-soft`, etc. See `DESIGN.md`.
- **Editor and preview share the theme.** Never import a light-only highlight.js
  theme or hardcode a white preview background.
- **Preserve encoding and line endings.** UTF-8/BOM and CRLF/LF must round-trip;
  see ADR-0021.
- **Keyboard defaults are a contract.** `Cmd/Ctrl+B` is bold, `Cmd/Ctrl+K` is
  link, `Cmd/Ctrl+\` is the sidebar, `Cmd/Ctrl+Shift+P` is the palette. See
  `docs/KEYBOARD.md`.
- **No telemetry or accounts.** Do not add analytics, crash uploads, or remote
  sync to the core. See ADR-0020.

## Where to look

| Question | Document |
| --- | --- |
| What is the product and who is it for? | `docs/PRODUCT.md` |
| What is shipped / next / out? | `docs/FEATURES.md` |
| How should the experience behave? | `docs/UX.md` |
| What does it look like? | `DESIGN.md` |
| What are the keyboard shortcuts? | `docs/KEYBOARD.md` |
| How do we meet WCAG 2.2 AA? | `docs/ACCESSIBILITY.md` |
| What is the delivery order? | `docs/ROADMAP.md` |
| How do the pieces fit together? | `docs/ARCHITECTURE.md` |
| How is the delivery program executed? | `docs/EXECUTION.md` |
| Why was this built this way? | `docs/DECISIONS.md`, `docs/adr/` |
| How do I test or drive the UI? | `docs/TESTING.md` |
| What are the security boundaries? | `docs/SECURITY_MODEL.md` |
| How do I cut a release? | `docs/RELEASING.md` |
| What was the OpenDesign brief/prototype? | `design/open-design-brief.md`, `design/prototype/index.html` |

Source layout:

- `src/components/` — React UI
- `src/stores/` — Zustand state and actions
- `src/lib/ipc.ts` — the only frontend IPC surface
- `src/lib/markdown.ts` — Markdown rendering and sanitization
- `src/styles/tokens.css` — semantic tokens and themes
- `src/styles/globals.css` — Tailwind mapping and base styles
- `src/styles/preview.css` — theme-aware preview typography
- `src-tauri/src/commands/` — Rust command implementations
- `src-tauri/src/models.rs` — serialized IPC models
- `design/` — OpenDesign brief, prototype, reference screenshots
- `docs/design/screenshots/` — visual reference screenshots
- `test/fixtures/workspace/` — known workspace for manual and E2E testing

## Workflow for a change

1. Read the relevant doc and the existing tests.
2. For UI work, update `DESIGN.md`/`docs/UX.md` first if the pattern is new.
3. Write or update the lowest-level test first (Rust command test, store test, or
   component test).
4. Make the smallest change that satisfies the behavior.
5. Run a focused test, then `npm run verify`.
6. For UI changes, drive the real app with the Tauri MCP tools (see
   `docs/TESTING.md`) and attach a screenshot. Use the OpenDesign prototype for
   visual reference, not as production code.
7. Check light/dark, 1280px and narrow widths, keyboard-only, focus restore, and
   reduced motion.
8. For anything touching IPC, security, or a new renderer, run the `reviewer`
   subagent (`/review`).
9. Report the exact commands run and their results. Never claim success without
   output.

## Definition of done

- `npm run verify` passes; UI changes also pass `npm run test:e2e`.
- New behavior has tests at the lowest appropriate layer.
- `docs/PRODUCT.md` is updated when behavior changes.
- `docs/FEATURES.md` is updated when status/scope changes.
- `docs/UX.md` is updated when a flow, state, or copy changes.
- `DESIGN.md` is updated when a token, component, or visual pattern changes.
- `docs/ARCHITECTURE.md` and an ADR are updated when the IPC contract, document
  model, parser, watcher, or module boundaries change.
- No raw hex colors, no emoji icons, no light-only preview, no `Cmd+B` sidebar.
- No coding file exceeds 500 lines; `npm run check:file-size` runs in
  `npm run check:js` and a baselined file has not grown. Split issues #71–#73
  remove the baseline.
- No new warnings, no hand-edited lockfiles, no build output committed.
- UI changes include a screenshot or a clear description of the verified flow.
- Accessibility: keyboard-only path, visible focus, no color-only status, and
  contrast checked.

## Tooling

- **Context7 MCP** is configured for current library documentation. Use it for
  Tauri, React, Rust, CodeMirror, and plugin API questions instead of relying on
  memory.
- **Tauri MCP** drives the running desktop app: screenshots, DOM snapshots,
  clicks, typing, console logs, and IPC monitoring. Start it with
  `npm run dev:agent`; that command merges `src-tauri/tauri.agent.conf.json`,
  which enables `withGlobalTauri` for the bridge only.
- **browse MCP** is for the browser-only Vite frontend and the design prototype.
  It cannot exercise Tauri commands.
- **agent-browser** is available for the static OpenDesign prototype and browser
  E2E screenshots. Use a named session and `set viewport 1440 900 1` for
  reference captures.
- **`MD_EDITOR_OPEN_PATH`** is a debug-only startup path for deterministic
  automation. Pass an absolute path (for example
  `$PWD/test/fixtures/workspace`) when starting `npm run dev:agent`; the app
  process runs from `src-tauri`.
- **`window.__MD_EDITOR__`** is exposed in development builds only. Use it from
  MCP `webview_execute_js` to inspect or set up state when clicking the UI is
  impractical.
- **OpenDesign skills** (`design-brief`, `frontend-design`,
  `impeccable-design-polish`, `web-design-guidelines`) are installed from
  `nexu-io/open-design` and pinned in `skills-lock.json`. They are design
  workflow skills, not runtime dependencies.

## Skills

- **Never write or edit a skill in this repository.** Do not create `SKILL.md`
  files.
- Skills come from trusted upstream sources and are recorded in
  `skills-lock.json`. The current set is installed from `rewrite-rs/skills`
  (BSD-3-Clause) and `nexu-io/open-design` (Apache-2.0) into `.agents/skills/`.
- Add or update skills only with `npx skills add <source>` /
  `npx skills update`, after reviewing the upstream `SKILL.md` and scripts. If no
  trusted skill fits, ask the user.

## Common pitfalls

- Native file dialogs are OS-level and cannot be driven by webview automation.
  Use `MD_EDITOR_OPEN_PATH` or mock the dialog in browser-mode E2E.
- `ipc_execute_command` can invoke app commands in current bridge versions, but
  plugin commands and capability behavior vary. Prefer `webview_execute_js` for
  store actions or browser-mode IPC mocks for deterministic assertions.
- Tauri command arguments use camelCase from JavaScript and snake_case in Rust.
  Serde model fields stay snake_case on the wire and in `src/lib/ipc.ts`.
- `Result<T, String>` becomes a rejected promise with a string. Preserve the
  `typeof err === "string"` fallback pattern.
- CodeMirror owns its document. External content is synced by the effect in
  `src/components/Editor.tsx`; do not re-create the editor on every keystroke.
- Theme changes must apply before paint to avoid a flash. Do not animate colors
  on first load.
- Do not use `white`, `black`, `gray-*`, or raw hex values in components; use
  semantic tokens.
- Do not add unlayered element resets like `button { color: inherit; font: inherit; }`.
  Tailwind preflight already handles form inheritance; unlayered resets beat the
  utility layer and break button colors/sizes.
- Do not use emoji as icons. Use the established 1.5px stroke icon family.
- `Cmd+B` is bold. The sidebar is `Cmd+\`. Do not reintroduce the conflict.
- The preview must not import `highlight.js/styles/github.css`; define code
  colors from theme tokens.
- `marked` normalizes some content; preserve CRLF/LF and BOM on save and test
  round-trips.
