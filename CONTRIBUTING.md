# Contributing

Thanks for taking a look at MD Editor.

## Development setup

```bash
npm ci
npm run dev:desktop
```

Read [AGENTS.md](AGENTS.md) first if you are using a coding agent. It maps the
architecture, invariants, and verification commands.

Run the checks before opening a pull request:

```bash
npm run verify
```

That covers Biome, TypeScript, Vitest, the IPC contract and version checks,
`cargo fmt --check`, `cargo clippy -- -D warnings`, and `cargo test`. For UI
changes, also run `npm run test:e2e`.

## Pull requests

- Keep changes focused and explain the user-facing effect.
- Add or update tests for behavior changes.
- Update `docs/PRODUCT.md` and `docs/ARCHITECTURE.md` when behavior or the IPC
  contract changes.
- For UI changes, include a screenshot or describe the flow you verified with
  `npm run dev:agent` and the Tauri MCP tools.
- Do not commit build output, local paths, lockfile hand-edits, or editor scratch
  files.

## Reporting bugs

Open an issue with the bug report template. Include the operating system, app
version, reproduction steps, and any relevant console output. Do not include
personal file contents.
