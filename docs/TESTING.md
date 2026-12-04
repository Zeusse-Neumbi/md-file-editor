# Testing

The repo uses a layered test strategy. Prefer the lowest layer that can prove the behavior.

| Layer | Tool | Command | Scope |
| --- | --- | --- | --- |
| Rust commands | `cargo test` | `npm run check:rust` | Path validation, file I/O, models |
| Store and pure logic | Vitest | `npm test` | State transitions, errors, helpers |
| Components | Vitest + Testing Library | `npm test` | Rendering and interaction |
| Browser E2E | WebdriverIO Tauri browser mode | `npm run test:e2e` | Full renderer flow with mocked IPC |
| Desktop verification | Tauri MCP | manual / agent workflow | Real webview, screenshots, console, IPC |

`npm run verify` runs lint, TypeScript, Vitest (145 tests), the IPC and version contracts, a
production build, and the Rust checks (40 tests, clippy, fmt). `npm run test:e2e` adds 3 browser
E2E specs and is required for renderer or user-flow changes.

## Frontend tests

Tests live in `src/__tests__/`. The setup file loads `@testing-library/jest-dom/vitest` and
cleans up renders automatically.

Guidelines:

- Mock `src/lib/ipc` at the module boundary; do not mock Tauri internals in unit tests.
- Reset the Zustand store in `beforeEach` with `useEditorStore.setState(...)`.
- Use `user-event` for interactions and `vi.useFakeTimers()` for debounce tests.
- Assert user-visible behavior, not implementation details.
- Add the first regression test at the lowest layer that reproduces the bug.

Run one file or one test:

```bash
npx vitest run src/__tests__/store.test.ts
npx vitest run src/__tests__/store.test.ts -t "should save file"
```

## Rust tests

Rust tests live beside the commands in `#[cfg(test)]` modules. Use `tempfile::TempDir` for file
tests and assert on error substrings that the frontend relies on.

```bash
cargo test --manifest-path src-tauri/Cargo.toml
cargo test --manifest-path src-tauri/Cargo.toml open_file
```

Path and save behavior must be tested for: missing paths, directories, wrong extensions,
uppercase/Markdown extensions, binary data, oversized files, permission failures, canonical
`..` segments, symlink escapes, dangling symlinks, atomic-write cleanup, permission preservation,
and writes outside the current file/workspace.

## Contract and version checks

```bash
npm run check:ipc       # Rust command registry vs src/lib/ipc.ts
npm run check:versions  # package.json / tauri.conf.json / Cargo.toml
```

These are intentionally simple string checks. They catch the most common multi-file drift without
adding code generation. If the checks fail, fix the source; do not weaken the script.

## Browser E2E

`test/e2e` uses `@wdio/tauri-service` in browser mode. It runs the Vite frontend in Chrome,
mocks `window.__TAURI_INTERNALS__.invoke`, and exercises real UI code without building Rust. The
suite covers sanitization, autosave, Ctrl/Cmd+S, the sidebar, `.markdown`/uppercase entries, and
folders whose names contain dots.

```bash
npm run test:e2e
```

The service starts Vite on port 1420 if no dev server is running. Tests should:

- Mock only the commands they exercise.
- Use roles, labels, or stable `data-testid` attributes.
- Avoid fixed sleeps; wait for elements or text.
- Save a screenshot on failure to `test/e2e/screenshots/`.

Browser mode cannot test native dialogs, window management, or real Rust round-trips. Use the
desktop MCP workflow for those.

The E2E stack is pinned to WebdriverIO 9 because the stable `@wdio/tauri-service` requires it.
`npm audit` therefore reports high advisories in development-only test dependencies; production
dependencies are audited separately and are clean. Do not move to WebdriverIO 10 until the service
publishes a stable compatible release.

## Desktop verification with Tauri MCP

Start the app with a deterministic fixture:

```bash
MD_EDITOR_OPEN_PATH=$PWD/test/fixtures/workspace npm run dev:agent
```

`dev:agent` merges `src-tauri/tauri.agent.conf.json`, which enables `withGlobalTauri` so the
bridge can execute JavaScript. The base and release configs do not enable it.

Then use the `tauri` MCP tools:

1. `driver_session` to connect.
2. `webview_dom_snapshot` to inspect the accessibility tree and get refs.
3. `webview_interact`, `webview_keyboard`, and `webview_wait_for` to drive a flow.
4. `webview_screenshot` to capture evidence.
5. `read_logs` to inspect console errors.
6. `ipc_monitor` + `ipc_get_captured` to inspect commands and arguments.

The bridge binds to `127.0.0.1:9223` and is registered only in debug builds. Stop the app when
finished.

### Automation escape hatches

- `MD_EDITOR_OPEN_PATH` opens a file or folder on launch. Use an absolute path (or
  `$PWD/...`) because the app process runs from `src-tauri`. Native dialogs cannot be automated.
- `window.__MD_EDITOR__` is available in development builds only:
  ```js
  window.__MD_EDITOR__.store.getState();
  await window.__MD_EDITOR__.store.getState().openFile("/path/to/file.md");
  ```
- `ipc_execute_command` can invoke app commands in current bridge versions, but plugin commands
  and capability behavior vary. Prefer `webview_execute_js` for store actions or browser-mode
  mocks for deterministic IPC assertions.

## Manual acceptance checklist

For a UI-affecting change:

- [ ] App launches with a fixture.
- [ ] The changed flow works with real files.
- [ ] Preview updates and remains sanitized.
- [ ] Autosave and manual save both work.
- [ ] Console shows no errors.
- [ ] A screenshot is attached to the PR.
- [ ] `npm run verify` passes.

## Flaky tests

Do not increase timeouts to hide a race. Find the missing wait or shared state. If a test is
genuinely flaky, quarantine it with an issue and keep the rest of the suite trustworthy.
