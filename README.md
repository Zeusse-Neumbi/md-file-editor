# MD Editor

A focused desktop Markdown editor with live preview, a file-tree workspace, and
autosave. Built with Tauri 2, React 19, TypeScript, and Rust.

[![CI](https://github.com/Zeusse-Neumbi/md-file-editor/actions/workflows/ci.yml/badge.svg)](https://github.com/Zeusse-Neumbi/md-file-editor/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/Zeusse-Neumbi/md-file-editor)](https://github.com/Zeusse-Neumbi/md-file-editor/releases)

![MD Editor screenshot](docs/screenshot.png)

## Why

Most Markdown editors either bury the preview behind a toggle or turn a single
file into a project. MD Editor keeps the source and rendered output side by
side, and adds a workspace tree only when you open a folder.

## Features

- **Split-pane editing** — Markdown source on the left, rendered preview on the right
- **Live preview** — GitHub Flavored Markdown with syntax highlighting
- **Autosave** — saves 1.5 seconds after you stop typing
- **Manual save** — `Ctrl+S` / `Cmd+S`
- **Single-file and folder modes** — open one `.md`/`.markdown` file or a whole workspace
- **File tree sidebar** — browse and switch between Markdown files
- **Drag and drop** — drop a Markdown file or folder onto the window
- **Keyboard shortcuts** — open file, open folder, toggle the sidebar, save
- **XSS protection** — rendered HTML is sanitized with DOMPurify before display
- **Atomic saves** — writes go through a temporary file and rename
- **External-change detection** — warns before overwriting a file changed by another app
- **Link and image handling** — web links open in your browser; local images render
- **Unsaved-changes prompt** — Save, Discard, or Cancel before closing the window

## Install

Installers are published on the [Releases page](https://github.com/Zeusse-Neumbi/md-file-editor/releases).
The release workflow builds:

| Platform | Packages |
| --- | --- |
| Linux | `.deb`, `.rpm`, `.AppImage` |
| macOS (Apple Silicon) | `.dmg` |
| Windows | `.msi`, `.exe` |

Linux packages are unsigned. macOS and Windows builds are unsigned development
builds, so the operating system may show a warning on first launch. Intel Mac
users can build from source with the steps below.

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
| `Ctrl+B` / `Cmd+B` | Toggle sidebar (folder mode) |

## Architecture

```mermaid
flowchart LR
    UI[React + CodeMirror 6] -->|invoke| IPC[Typed IPC layer]
    IPC --> Rust[Tauri commands]
    Rust --> FS[(Local filesystem)]
    UI --> Preview[marked + DOMPurify]
```

The frontend never touches the filesystem directly. File reads, writes, folder
listing, and file-status checks go through typed commands in `src-tauri`; the
Rust side canonicalizes paths, restricts writes to the open file or workspace,
and performs atomic saves. Markdown is rendered with `marked`, sanitized with
DOMPurify, and highlighted with `highlight.js`.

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
| Styling | Tailwind CSS 4 |
| Layout | react-resizable-panels |
| Tests | Vitest + WebdriverIO + Rust `#[test]` |

## Project structure

```text
md-file-editor/
├── AGENTS.md             # Map for coding agents
├── src/                  # React frontend
│   ├── components/       # Editor, Preview, Sidebar, TitleBar, Toast
│   ├── lib/              # IPC wrappers, Markdown, file picker
│   ├── stores/           # Zustand editor state
│   └── __tests__/        # Vitest suite
├── src-tauri/            # Rust backend and Tauri configuration
│   └── src/commands/     # File and app commands
├── docs/                 # Architecture, product, testing, security
├── scripts/              # Contract and version checks
├── test/                 # E2E suite and workspace fixtures
└── .github/workflows/    # CI and release automation
```

## Testing

```bash
npm run verify            # lint, types, unit tests, build, Rust checks
npm test                  # 145 frontend tests
npm run test:e2e          # 3 browser-mode E2E specs
npm run typecheck         # TypeScript, no emit
cd src-tauri && cargo test # 40 Rust tests
```

The suite covers Markdown rendering and sanitization, store and save races,
autosave, external-change conflicts, the close prompt, editor history reset,
preview links/images, and the sidebar. CI also runs `cargo fmt --check`,
`cargo clippy -- -D warnings`, `cargo audit`, a production dependency audit,
CodeQL, dependency review, and the browser E2E suite. Dependabot keeps npm,
Cargo, and GitHub Actions dependencies current.

### Working with AI agents

The repository is set up for agent-assisted development. Start with
[AGENTS.md](AGENTS.md); it maps the commands, invariants, and deeper docs.
`npm run dev:agent` starts the desktop app with the development-only MCP bridge,
so an agent can take screenshots, inspect the DOM, and read console/IPC logs.
Pass `MD_EDITOR_OPEN_PATH=$PWD/test/fixtures/workspace` to launch into a known
workspace without driving a native dialog.

See [docs/TESTING.md](docs/TESTING.md) for the browser E2E and MCP workflows, and
[docs/SECURITY_MODEL.md](docs/SECURITY_MODEL.md) for the trust boundaries.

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

## Limitations and next steps

- No multi-tab editing or split views beyond the editor/preview pane.
- No search-and-replace across a workspace.
- No Git integration or live file watching yet. External changes are detected
  when a save is attempted, not immediately.
- Release packages are unsigned, so macOS and Windows show first-launch
  warnings.
- Local preview images are limited to PNG/JPEG/GIF/WebP/SVG/AVIF/BMP/ICO files
  under `$HOME`, `$DESKTOP`, or `$DOCUMENT`; remote images remain blocked by the CSP.
- Syntax highlighting covers the bundled common languages; other fenced code
  blocks render as plain code.
- Large documents are rendered in one pass; virtualized preview is future work.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the development workflow and
[SECURITY.md](SECURITY.md) for vulnerability reporting.

## License

[MIT](LICENSE) © 2026 Neumbi Kemgang Zeusse
