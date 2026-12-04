# Security Policy

## Supported versions

Only the latest tagged release is supported with security fixes.

## Reporting a vulnerability

Please do not open a public issue for a security problem. Report it privately
through GitHub's **Report a vulnerability** button on the repository's Security
tab, or email the maintainer at the address on the GitHub profile.

Include the affected version, operating system, reproduction steps, and impact.
You will receive an acknowledgement as soon as possible.

## Scope

MD Editor is a local desktop application. Relevant reports include unsafe
Markdown rendering, path traversal in file operations, and unintended command
execution. Reports about the security of third-party dependencies are welcome
but should also be sent upstream.

See [docs/SECURITY_MODEL.md](docs/SECURITY_MODEL.md) for the trust boundaries
and the development-only MCP bridge.

## Dependency and code scanning

- Public repository secret scanning and push protection are enabled.
- CodeQL (JavaScript/TypeScript, Rust, and GitHub Actions), dependency review,
  Dependabot, `cargo audit`, and a production-only `npm audit` run in CI.
- Production npm dependencies audit clean. The WebdriverIO 9 E2E stack has
  development-only advisories that are tracked in
  [docs/DECISIONS.md](docs/DECISIONS.md) (ADR-009); do not report those as
  shipped application vulnerabilities.
