# Releasing

Releases are built by `.github/workflows/release.yml` when a `v*` tag is pushed.

## Before tagging

1. Start from a clean `main` with green CI.
2. Update the version in all three sources:
   - `package.json`
   - `src-tauri/tauri.conf.json`
   - `src-tauri/Cargo.toml`
3. Run `npm install` or `cargo check` so `Cargo.lock` reflects the version.
4. Run `npm run verify` and `npm run test:e2e`.
5. Update `CHANGELOG.md` if one exists, or write release notes from `git log`.
6. Commit the version bump.

```bash
npm run check:versions
npm run verify
npm run test:e2e
```

The release workflow runs a `Verify release` preflight before building any platform artifact. It
checks that the tag matches the version, then runs the frontend suite, production build, browser
E2E, production dependency audit, Rust fmt/clippy/tests, and `cargo audit`. All Actions are pinned
to full commit SHAs. Do not publish a tag if the preflight is red.

## Tag and release

```bash
git tag v0.2.0
git push origin v0.2.0
```

The release workflow builds Linux, macOS, and Windows artifacts and publishes them to the GitHub
release. Linux packages are unsigned. macOS and Windows builds are unsigned development builds.
CodeQL, dependency review, and Dependabot run independently; a security alert does not block a
release, but review open alerts before tagging.

## After tagging

- Confirm all platform jobs passed.
- Verify the release notes and asset names.
- Smoke-test at least one installer on a clean machine or VM.
- If a job failed, fix forward with a new patch tag; do not move an existing tag.

## Rollback

Delete the broken release and tag only if no users could have downloaded it. Otherwise publish a
new patch release and mark the previous one as superseded in the notes.
