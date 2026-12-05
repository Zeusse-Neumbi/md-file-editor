# Security model

MD Editor handles untrusted file content and runs with the user's filesystem permissions. The
security model is intentionally small: the renderer is untrusted, Rust validates every write, and
the MCP bridge is a development-only tool. Rich-content renderers, workspace indexing, search, and
export expand the surface; each gets the same allowlist discipline.

## Trust boundaries

```mermaid
flowchart TB
    MD[Untrusted Markdown] --> RENDER[marked + highlight.js + DOMPurify]
    RENDER --> WEBVIEW[Renderer]
    WEBVIEW -->|typed invoke| CMD[Rust commands]
    CMD -->|atomic write| FS[(Filesystem)]
    MCP[Tauri MCP bridge] -.->|debug builds only, 127.0.0.1| WEBVIEW
```

- **Markdown is untrusted.** It can contain arbitrary HTML, links, images, math, and diagram
  fences. Sanitization is mandatory for every renderer.
- **The renderer is less trusted than Rust.** Any script that runs in the webview can invoke
  registered app commands. Validation must not rely on the UI.
- **The filesystem is the user's.** The app may read and write Markdown files the user opens; it
  must not silently write elsewhere.
- **The workspace is a read boundary.** Watcher, tree, search, and attachments stay inside the
  canonical workspace root. Paths outside it are rejected, not merely hidden.

## Markdown sanitization

`src/lib/markdown.ts` is the only place that converts Markdown to HTML:

1. `marked` parses GFM with line breaks (current); the target pipeline is `markdown-it` plus
   maintained plugins for footnotes, frontmatter, callouts, and anchors.
2. `highlight.js` highlights fenced code using the registered language subset.
3. Math renders through KaTeX to **MathML**; Mermaid renders with `securityLevel: "strict"` and no
   HTML labels; its SVG is sanitized with DOMPurify’s SVG profile.
4. DOMPurify sanitizes with an explicit tag and attribute allowlist.

Rules:

- Never pass raw file content to `dangerouslySetInnerHTML`.
- Never add `style`, `script`, `iframe`, `object`, `embed`, or event-handler attributes to the
  allowlist without a security review.
- `class` is restricted to highlight.js class tokens (`hljs`, `hljs-*`, `language-*`). Arbitrary
  Tailwind utility classes from a document must never reach the DOM; they could cover or spoof the
  app chrome.
- `target` is not allowed. Preview clicks are intercepted: `http`, `https`, and `mailto` open in
  the user's browser through `tauri-plugin-opener`; relative and active/local schemes are blocked.
- Relative images are resolved against the open file and loaded through Tauri's scoped `asset:`
  protocol. Remote images remain blocked by the CSP.
- Add regression tests for new tags or attributes.
- Never allow `style` attributes from Markdown. KaTeX MathML and sanitized Mermaid SVG are the only
  rich outputs; they must not carry user-controlled attributes.
- A diagram or equation that fails to render shows its source. It must not inject a fallback HTML
  string that bypasses sanitization.
- Frontmatter is data, not executable configuration. Never evaluate YAML tags or custom constructors.

## Filesystem commands

Custom Tauri commands are allowed for the app webview by default. The `fs` plugin is not
registered, and its capability/scope has been removed. Validation lives in Rust:

- `open_file` accepts only `.md` and `.markdown` (case-insensitive), rejects directories, binary
  data, invalid UTF-8, files over the configured limit (5 MB today, 10 MB target), and records the
  canonical path as the current file.
- `save_file` accepts only Markdown paths and writes only to the current canonical file or a
  canonical path inside the open workspace root. It rejects missing parents, directories,
  dangling symlinks, symlink escapes, and paths outside the allowlist.
- Saves are atomic: write a temporary file in the target directory, flush it, preserve existing
  permissions, rename over the target, and best-effort fsync the parent directory on Unix. A
  failed write never truncates the original file.
- `open_directory` accepts a directory, canonicalizes it, lists one level, and records it as the
  workspace root. Non-Markdown entries are returned with `is_markdown: false` and hidden by the
  sidebar.
- Planned workspace commands (`create_file`, `create_directory`, `rename_path`, `delete_path`,
  `list_directory`, `search_workspace`, `watch_workspace`, `save_attachment`) reuse the same
  canonicalization and workspace-root checks. No general `read_file`/`write_file` command is added.
- Delete prefers the operating system trash; permanent delete requires an explicit confirmation and
  a separate command path.
- `check_file_status` returns existence and modification time in **milliseconds**. The renderer
  uses it to refuse overwriting a file changed outside the editor.
- The file watcher emits events only for paths inside the open workspace. It ignores `.git`,
  `node_modules`, and configured globs. Events are debounced; a bulk change triggers a directory
  refresh, not an event per file.
- `save_attachment` accepts only raster image extensions by default, writes to an `assets/`
  directory inside the workspace, rejects collisions, and returns a relative path. SVG attachments
  are disabled until their sanitization is reviewed.
- `search_workspace` is read-only, capped, and scoped to the workspace. It never follows symlinks
  outside the root.
- Encoding is UTF-8 with optional BOM. Invalid UTF-8 is rejected. CRLF/LF is detected and preserved;
  the app must not silently normalize line endings.
- File commands are marked `#[tauri::command(async)]` so blocking I/O does not run on the main
  thread.
- Errors are returned as strings and shown to the user; they must not panic.

Do not add a general-purpose `read_file`/`write_file` command. Add a domain-specific command with
validation and tests.

## Tauri capabilities

`src-tauri/capabilities/default.json` grants the main window:

- `core:default` and `core:window:allow-destroy` (the close flow uses `destroy()` after the user
  decides).
- `dialog:allow-open` for native file/folder pickers. The broader `dialog:default` set is not
  granted; the app's close/conflict prompts are in-app modals, not native dialogs.
- `opener:default` for external links.
- `mcp-bridge:default` for the development bridge.

The previous `fs:default` and `$HOME`/`$DESKTOP`/`$DOCUMENT` filesystem scope were removed: they
did not constrain custom commands and granted permissions the app never used.

Keep capabilities least-privilege. Do not widen the asset scope or add remote URL access without a
security review. Review capability changes in the same PR as the command that needs them.

## CSP and asset protocol

`src-tauri/tauri.conf.json` sets:

```text
default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: asset: http://asset.localhost; connect-src 'self' ipc: http://ipc.localhost; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'none';
```

The asset protocol is enabled only for common image extensions under `$HOME`, `$DESKTOP`, and
`$DOCUMENT`. Remote images are deliberately not fetched. The production config does not enable
`withGlobalTauri`; `npm run dev:agent` merges `src-tauri/tauri.agent.conf.json`, which enables it
only for the development bridge.

New renderers must keep the CSP strict. Do not add `unsafe-eval`, remote font/image origins, or a
broad `connect-src` for convenience. Mermaid must not require `eval`; if a renderer does, it is the
wrong renderer.

## MCP bridge

The Tauri MCP bridge is a development tool:

- It is registered only under `#[cfg(debug_assertions)]`.
- It binds to `127.0.0.1`, not `0.0.0.0`.
- It is unauthenticated by design; never expose it on a network or in a release.
- It can execute JavaScript in the webview. Treat it like a debugger.
- `tauri-plugin-mcp-bridge` is pinned to `0.13.3`; re-review on upgrade.

## Secrets and supply chain

- No API keys, tokens, or `.env` files are committed or read by the app.
- Secret scanning and push protection are enabled on the public repository; private vulnerability
  reporting is enabled through `SECURITY.md`.
- Lockfiles are generated by package managers; do not hand-edit them.
- New dependencies need a reason, a maintained upstream, and a quick risk review.
- CI uses `npm ci`, `--locked` Cargo commands, least-privilege workflow permissions, SHA-pinned
  Actions, `npm audit --omit=dev`, and `cargo audit`.
- CodeQL, dependency review, and Dependabot are configured in `.github/`.
- `npm audit` currently reports 17 high advisories in the WebdriverIO 9 E2E stack. They are
  development-only; production dependencies report zero vulnerabilities. The stable
  `@wdio/tauri-service` requires WebdriverIO 9, so the stack cannot move to WebdriverIO 10 without
  a prerelease service. Track upstream before changing it.
- `cargo audit` reports four allowed unmaintained-crate warnings (`chrono`, `zbus_names`,
  `zvariant`, `zvariant_derive`), all transitive and without a fixed upgrade. It reports zero
  vulnerabilities.

## Export and clipboard

- HTML export reuses `renderMarkdown`, so sanitization applies to exported files too.
- Images in HTML export are embedded as data URLs only when the user opts in. Otherwise paths stay
  relative and portable.
- PDF export uses the system print dialog and a print stylesheet; it does not shell out to an
  arbitrary converter.
- Copy-as-HTML uses the sanitized preview HTML, not a second renderer.
- Export never mutates the source document.

## Updates and network

The core app makes no network calls. The only planned default exception is an **opt-in** update
check:

- Tauri updater with signed manifests and signature verification.
- The check is explicit and documented; the app remains fully usable offline.
- A failed check never blocks work and never uploads document content.
- No telemetry, analytics, or crash-report upload in the core.
- Remote images, remote fonts, and remote Markdown embeds stay blocked.

## AI stance

Local AI is not part of the core. If added later:

- It is opt-in and local-first (Ollama/BYO), with a clear context scope.
- It never sends document content without an explicit user action.
- It marks generated text for authorship, so the file does not silently become a mix of human and
  machine text.
- It is removable and never becomes the default writing surface.
- A new ADR and a security review are required before implementation.

## Reporting

See `SECURITY.md` for the private reporting process. Do not open a public issue with exploit
details or private file contents.
