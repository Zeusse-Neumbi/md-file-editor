# MD Editor

A calm, fast, local-first Markdown workspace for people who write every day.
Built with Tauri 2, React 19, TypeScript, and Rust.

![MD Editor workspace in the Paper theme](docs/design/screenshots/app-workspace-light.png)

## Why

Most Markdown editors either bury the preview behind a toggle or turn a single
file into a project. MD Editor keeps the source and rendered output together,
adds a workspace only when you open a folder, and treats the page — not the
chrome — as the product.

The design direction is **warm editorial**: a paper canvas, one terracotta
accent, a serif prose face, a quiet sans UI face, and a graphite dark theme with
the same hierarchy. It is documented as a contract in [`DESIGN.md`](DESIGN.md)
and produced with the [OpenDesign](https://github.com/nexu-io/open-design)
workflow.

## Status

The current `0.1` release is the foundation. The design system, welcome screen,
status bar, and theme work are in progress; tabs, search, the recursive
workspace, rich Markdown, and export are specified and phased in
[`docs/ROADMAP.md`](docs/ROADMAP.md).

| Area | Status |
| --- | --- |
| One-file editing, autosave, atomic saves, conflict handling | Shipped |
| Split editor + sanitized preview, GFM, syntax highlighting | Shipped |
| Top-level workspace sidebar | Shipped |
| Paper/Graphite themes, welcome, status bar, design tokens | Shipped (foundation) |
| Tabs, session restore, command palette, quick open, outline | Planned |
| Recursive tree, file operations, watcher, workspace search | Planned |
| Math, Mermaid, footnotes, frontmatter, callouts, images, export | Planned |

See [`docs/FEATURES.md`](docs/FEATURES.md) for the full registry and acceptance
criteria. Nothing in the roadmap is claimed as shipped until it is tested.

## Install

Installers are published on the [Releases page](https://github.com/Zeusse-Neumbi/md-file-editor/releases).
The release workflow builds:

| Platform | Packages |
| --- | --- |
| Linux | `.deb`, `.rpm`, `.AppImage` |
| macOS (Apple Silicon) | `.dmg` |
| Windows | `.msi`, `.exe` |

Linux packages are unsigned. macOS and Windows builds are currently unsigned
development builds, so the operating system may show a warning on first launch.
Signed and notarized builds are a release requirement in
[`docs/RELEASING.md`](docs/RELEASING.md).

## Build from source

### Prerequisites

- Node.js 24+ and npm
- Rust toolchain via [rustup](https://rustup.rs/)
- Linux system dependencies:

```bash
sudo apt update && sudo apt install \
  libwebkit2gtk-4.1-dev \
  build-essential \
  curl \
  wget \
  file \
  libxdo-dev \
  libssl-dev \
  libayatana-appindicator3-dev \
  librsvg2-dev
```

For macOS and Windows prerequisites, see the
[Tauri prerequisites guide](https://v2.tauri.app/start/prerequisites/).

### Run in development

```bash
git clone https://github.com/Zeusse-Neumbi/md-file-editor.git
cd md-file-editor
npm ci
npm run dev:desktop
```

### Build a package

```bash
npm run tauri build
```

Artifacts are written to `src-tauri/target/release/bundle/`.

## Usage

Open a Markdown file with **Open file**, `Ctrl+O` / `Cmd+O`, or by dropping a
file onto the window. Open a folder with **Open folder**, `Ctrl+Shift+O` /
`Cmd+Shift+O`, or by dropping a folder onto the window.

When a folder is open, the sidebar lists its Markdown files. Click a file to
open it; the editor autosaves changes after 1.5 seconds, and `Ctrl+S` saves
immediately.

| Shortcut | Action |
| --- | --- |
| `Ctrl+O` / `Cmd+O` | Open file |
| `Ctrl+Shift+O` / `Cmd+Shift+O` | Open folder |
| `Ctrl+S` / `Cmd+S` | Save |
| `Ctrl+B` / `Cmd+B` | Bold (formatting command planned; no longer toggles the sidebar) |
| `Ctrl+\` / `Cmd+\` | Toggle sidebar |

The full planned map is in [`docs/KEYBOARD.md`](docs/KEYBOARD.md). The sidebar
shortcut is now `Cmd+\`, so `Cmd+B` can mean bold as soon as formatting commands
land.

## Design

- [`DESIGN.md`](DESIGN.md) — tokens, typography, layout, components, motion,
  accessibility, and anti-AI-slop rules.
- [`design/open-design-brief.md`](design/open-design-brief.md) — the OpenDesign
  brief, resolved dimensions, and deviation notes.
- [`design/prototype/index.html`](design/prototype/index.html) — a runnable
  high-fidelity prototype of the workspace, welcome, palette, settings, outline,
  modes, and light/dark themes.
- [`docs/design/screenshots/`](docs/design/screenshots/) — reference screenshots
  in Paper and Graphite.

The design uses OpenDesign’s `warm-editorial` system as a base and adapts it to
a desktop writing app. The four OpenDesign skills used are pinned in
`skills-lock.json`.

## Documentation

Start at [`docs/README.md`](docs/README.md). The source-of-truth order is:

1. [`docs/PRODUCT.md`](docs/PRODUCT.md) — behavior and scope
2. [`docs/UX.md`](docs/UX.md) — experience, flows, states, copy
3. [`DESIGN.md`](DESIGN.md) — visual contract
4. [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — system boundaries and IPC
5. [`docs/FEATURES.md`](docs/FEATURES.md) — delivery status
6. [`docs/adr/`](docs/adr/README.md) — architecture decisions
7. Code and tests

## Architecture

```mermaid
flowchart LR
    UI[React + CodeMirror 6] -->|typed IPC| CMD[Tauri commands]
    CMD --> FS[(Local filesystem)]
    UI --> MD[marked + DOMPurify]
    MD --> PREVIEW[Preview pane]
    WATCH[Rust watcher] --> CMD
    SEARCH[Rust search] --> CMD
```

The frontend never touches the filesystem directly. File reads, writes, folder
listings, watching, search, and attachments go through typed commands in
`src-tauri`; the Rust side canonicalizes paths, restricts writes to the open
file or workspace, and performs atomic saves. Markdown is rendered through a
single sanitizer path (`src/lib/markdown.ts`).

The target architecture adds a per-document model, tabs, a Rust workspace index,
a watcher, workspace search, and rich Markdown renderers. See
[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) and the ADRs.

## Tech stack

| Layer | Technology |
| --- | --- |
| Desktop framework | Tauri 2 |
| Backend | Rust 2024 |
| Frontend | React 19 + TypeScript |
| Build tool | Vite 8 |
| Editor | CodeMirror 6 |
| Markdown | marked + highlight.js |
| Sanitizer | DOMPurify |
| State | Zustand 5 |
| Styling | Tailwind CSS 4 + semantic tokens |
| Layout | react-resizable-panels |
| Tests | Vitest + WebdriverIO + Rust `#[test]` |

## Project structure

```text
md-file-editor/
├── DESIGN.md             # OpenDesign brand/interface contract
├── docs/                 # Product, UX, architecture, ADRs, testing
├── design/               # OpenDesign brief, prototype, screenshots
├── src/                  # React frontend
│   ├── components/       # Editor, Preview, Sidebar, TitleBar, StatusBar
│   ├── lib/              # IPC wrappers, Markdown, file picker
│   ├── stores/           # Zustand editor state
│   └── styles/           # Tokens, globals, preview
├── src-tauri/            # Rust backend and Tauri configuration
│   └── src/commands/     # File and app commands
├── scripts/              # Contract, version, contrast checks
├── test/                 # E2E suite and workspace fixtures
└── .github/workflows/    # CI and release automation
```

## Testing

```bash
npm run verify            # lint, types, unit tests, build, Rust checks
npm test                  # Vitest
npm run test:e2e          # browser-mode E2E
npm run typecheck         # TypeScript, no emit
cd src-tauri && cargo test # Rust tests
```

The suite covers Markdown rendering and sanitization, store and save races,
autosave, external-change conflicts, the close prompt, editor history reset,
preview links/images, and the sidebar. CI also runs `cargo fmt --check`,
`cargo clippy -- -D warnings`, `cargo audit`, a production dependency audit,
CodeQL, dependency review, and the browser E2E suite.

Design checks add token contrast, visual regression screenshots, axe-core, and
keyboard-only passes. See [`docs/TESTING.md`](docs/TESTING.md).

### Working with AI agents

The repository is set up for agent-assisted development. Start with
[`AGENTS.md`](AGENTS.md); it maps the commands, invariants, and deeper docs.
`npm run dev:agent` starts the desktop app with the development-only MCP bridge,
so an agent can take screenshots, inspect the DOM, and read console/IPC logs.
Pass `MD_EDITOR_OPEN_PATH=$PWD/test/fixtures/workspace` to launch into a known
workspace without driving a native dialog.

See [`docs/TESTING.md`](docs/TESTING.md) for the browser E2E and MCP workflows,
and [`docs/SECURITY_MODEL.md`](docs/SECURITY_MODEL.md) for the trust boundaries.

## Design notes

- **Filesystem access stays in Rust.** The React layer calls a small typed IPC
  surface instead of using browser filesystem APIs. That keeps path handling and
  error reporting in one place.
- **Autosave is debounced, not periodic.** A 1.5-second timer resets on each
  keystroke, so long writing sessions do not produce a write per character.
- **Markdown is untrusted input.** `marked` output passes through DOMPurify
  before it reaches the preview. The app does not render raw HTML from a file
  without sanitization.
- **The workspace tree is optional.** Single-file mode has no sidebar; opening a
  folder adds one and keeps the last-opened file in the editor.
- **The page is the product.** The design contract keeps chrome quiet, uses one
  accent, and makes the editor and preview share the same typography and theme.

## Limitations and next steps

- No multi-tab editing yet; tabs are Phase 1.
- No search-and-replace across a workspace yet.
- No Git integration or live file watching yet. External changes are detected
  when a save is attempted, not immediately.
- Release packages are unsigned, so macOS and Windows show first-launch
  warnings. Signing is a release requirement.
- Local preview images are limited to PNG/JPEG/GIF/WebP/SVG/AVIF/BMP/ICO files
  under `$HOME`, `$DESKTOP`, or `$DOCUMENT`; remote images remain blocked by the
  CSP.
- Syntax highlighting covers the bundled common languages; other fenced code
  blocks render as plain code.
- Large documents are rendered in one pass; preview pausing is Phase 3.

See [`docs/ROADMAP.md`](docs/ROADMAP.md) for the ordered plan and exit criteria.

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md) for the development workflow and
[`SECURITY.md`](SECURITY.md) for vulnerability reporting. Design changes should
start with `DESIGN.md` and `docs/UX.md`; behavior changes should start with
`docs/PRODUCT.md`.

## License

[MIT](LICENSE) © 2026 Neumbi Kemgang Zeusse
