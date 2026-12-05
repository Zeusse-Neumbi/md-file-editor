# ADR-0009: Keep WebdriverIO 9 for browser E2E

- Status: Accepted, revisit when `@wdio/tauri-service` ships a stable WebdriverIO 10 peer
- Date: 2026
- Related: `test/e2e/`

## Context

The stable Tauri service requires WebdriverIO 9; WebdriverIO 10 is incompatible.

## Decision

Keep the E2E suite on the aligned 9.x set.

## Consequences

- `npm audit` reports high advisories in the development-only tree.
- Production dependencies audit clean.
- Moving to WebdriverIO 10 requires a stable service release or a replacement
  browser harness.
