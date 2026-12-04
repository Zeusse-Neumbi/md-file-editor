# Releasing

Releases are built by `.github/workflows/release.yml` when a `v*` tag is pushed.
A release is not “done” until it is signed, smoke-tested, and documented.

## 1. Before tagging

1. Start from a clean `main` with green CI.
2. Update the version in all three sources:
   - `package.json`
   - `src-tauri/tauri.conf.json`
   - `src-tauri/Cargo.toml`
3. Run `npm install` or `cargo check` so `Cargo.lock` reflects the version.
4. Run `npm run verify` and `npm run test:e2e`.
5. Update `CHANGELOG.md` if one exists, or write release notes from `git log`.
6. Update the design screenshots if the UI changed:
   `docs/design/screenshots/`.
7. Commit the version bump.

```bash
npm run check:versions
npm run verify
npm run test:e2e
```

The release workflow runs a `Verify release` preflight before building any
platform artifact. It checks that the tag matches the version, then runs the
frontend suite, production build, browser E2E, production dependency audit,
Rust fmt/clippy/tests, and `cargo audit`. All Actions are pinned to full commit
SHAs. Do not publish a tag if the preflight is red.

## 2. Signing and notarization

Unsigned builds are development builds. Public releases must be signed.

### macOS

- Use a Developer ID Application certificate.
- Sign the `.app` and `.dmg` with hardened runtime.
- Notarize with `notarytool` and staple the ticket.
- Verify with `spctl --assess --type execute` and a clean-machine launch.
- Publish the notarized DMG; keep the certificate and credentials in CI secrets.

### Windows

- Sign the `.msi`/`.exe` with an EV certificate or an approved cloud signing
  service.
- Timestamp signatures.
- Verify with `signtool verify /pa`.
- Test SmartScreen reputation on a clean VM.

### Linux

- Build `.deb`, `.rpm`, and `.AppImage`.
- Publish checksums.
- Keep the Flathub/AUR manifests in sync when those channels are enabled.
- Document any sandbox/portal limitations.

## 3. Auto-update

- Use the Tauri updater with signed manifests and signature verification.
- Update checks are opt-in and documented as the only default network exception.
- The app must remain fully usable offline; a failed check never blocks work.
- Test an update from the previous public version to the new one on each
  platform.

## 4. Packages and channels

| Channel | Target |
| --- | --- |
| Direct downloads | macOS DMG, Windows MSI/EXE, Linux deb/rpm/AppImage |
| Homebrew | macOS cask |
| Winget / Scoop | Windows |
| AUR / Flathub | Linux, when the release cadence is stable |

Publish checksums for every asset. Do not publish an unsigned artifact as
“stable”; keep a clearly labeled development channel if signing is not ready.

## 5. Tag and release

```bash
git tag v0.2.0
git push origin v0.2.0
```

The release workflow builds Linux, macOS, and Windows artifacts and publishes
them to the GitHub release. CodeQL, dependency review, and Dependabot run
independently; a security alert does not block a release, but review open alerts
before tagging.

## 6. After tagging

- Confirm all platform jobs passed.
- Verify the release notes and asset names.
- Smoke-test at least one installer on a clean machine or VM:
  - launch, open a file, edit, save, close, reopen
  - open a folder, expand a nested directory
  - external change banner
  - export HTML and print/PDF
  - window resize/restore
  - file association / “Open with”
- Attach or link the design screenshots for the release.
- Check the privacy statement: no telemetry, no accounts, no network by default.
- Update the website download links and the README version if needed.

## 7. Rollback

- Delete the broken release and tag only if no users could have downloaded it.
- Otherwise publish a new patch release and mark the previous one as superseded
  in the notes.
- Never move an existing tag; users and caches may already have it.
- If the issue is data loss or security, publish a clear advisory and a fix
  forward; do not downplay it.

## 8. Release quality checklist

- [ ] `npm run check:versions`
- [ ] `npm run verify`
- [ ] `npm run test:e2e`
- [ ] Design screenshots updated (light/dark/narrow/key screens)
- [ ] Accessibility pass (keyboard + axe + one screen reader)
- [ ] Signed/notarized artifacts verified
- [ ] Update path tested from the previous version
- [ ] Clean-machine smoke test on each platform
- [ ] Release notes are human-readable, not a raw commit list
- [ ] No unsigned artifact labeled stable
- [ ] No telemetry or network surprise in the release build

## 9. Versioning

Use semantic versioning:

- `0.x` for pre-1.0 product milestones.
- Patch releases for fixes and small polish.
- Minor releases for new capabilities.
- Major releases for breaking data/format/behavior changes.

The three version sources must match; `npm run check:versions` enforces it.
