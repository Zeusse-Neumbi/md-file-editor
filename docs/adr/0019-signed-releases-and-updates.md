# ADR-0019: Signed releases and opt-in updates

- Status: Accepted
- Date: 2026-12-04
- Related: `docs/RELEASING.md`, `.github/workflows/release.yml`

## Context

Unsigned macOS and Windows builds trigger scary first-launch warnings and
undermine trust. A desktop app also needs a safe update path, but the core
promises no network calls by default.

## Decision

- Sign macOS builds with a Developer ID and notarize them.
- Sign Windows builds and publish verifiable installers.
- Publish Linux `.deb`, `.rpm`, `.AppImage`, and a Flathub/AUR path where
  feasible.
- Use the Tauri updater with signed manifests. Update checks are opt-in and
  documented as the only default network exception.
- Keep the app fully usable offline; a failed update check never blocks work.
- Add Homebrew/Winget/Scoop packaging when the release cadence is stable.

## Consequences

- Certificates and CI secrets become part of the release checklist.
- Signing must be tested on clean machines, not only developer machines.
- The “no network by default” invariant has one explicit, user-controlled
  exception.
- Release notes and a rollback plan are required.
