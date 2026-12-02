---
name: Release
description: Use when bumping the app version, updating release notes, tagging a release, or troubleshooting the release workflow.
---

# Release workflow

Read `docs/RELEASING.md` first.

## 1. Prepare

1. Start from a clean `main` with green CI.
2. Update the version in all three places:
   - `package.json`
   - `src-tauri/tauri.conf.json`
   - `src-tauri/Cargo.toml`
3. Update `Cargo.lock` by running `cargo check --manifest-path src-tauri/Cargo.toml`.
4. Update release notes or `CHANGELOG.md`.
5. Commit the version bump.

## 2. Verify

```bash
npm run check:versions
npm run verify
```

Do not tag if either fails.

## 3. Tag

```bash
git tag vX.Y.Z
git push origin vX.Y.Z
```

The release workflow builds Linux, macOS, and Windows artifacts. Linux packages are unsigned;
macOS and Windows builds are unsigned development builds.

## 4. Post-release

- Confirm every platform job passed.
- Verify asset names and release notes.
- Smoke-test at least one installer.
- Fix forward with a new patch tag; never move an existing tag.

## Troubleshooting

- Version mismatch: run `npm run check:versions`; fix all three sources.
- Missing artifact: inspect the platform job, not just the aggregate workflow.
- Linux build dependency failure: compare with `.github/workflows/ci.yml` and the Tauri
  prerequisites.
- macOS/Windows signing warnings: expected for unsigned builds.
