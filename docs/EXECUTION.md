# Execution protocol

This document is the operating contract for the v1.0 delivery program. It turns
the roadmap into GitHub issues that an orchestrator agent can execute without
re-reading the whole repository for every change. Product behavior still lives in
[`PRODUCT.md`](PRODUCT.md); the feature registry is [`FEATURES.md`](FEATURES.md);
architecture is [`ARCHITECTURE.md`](ARCHITECTURE.md). This file only defines how
work is sliced, routed, reviewed, and proven.

## 1. Scope

**Target:** v1.0 product-complete, as defined by `PRODUCT.md` and the P0/P1 rows
in `FEATURES.md`.

**Out of scope for this program:**

- Phase 4 moat work: Git UI, local AI, sync/publish, mobile, plugin marketplace.
- Wiki links, block-based WYSIWYG, custom keybindings.
- Signing certificates, notarization credentials, store accounts, and manual
  platform sign-off. The agent prepares the scripts and checklists; a human
  completes the release gate.

Design is frozen. A change to `DESIGN.md`, design tokens, or an established
visual pattern needs a `design-change` issue and human notification before code.
A behavior change needs a `spec-change` issue linked to `PRODUCT.md`. Updates
that only record already-approved behavior are normal docs work. The reviewer
blocks a PR that touches these surfaces without the matching label.

## 2. Issue hierarchy

```text
Milestone (M0–M9)
└── Epic (EP-xx)
    └── Story (xx.y)
        └── Leaf task (xx.y.z)  ← exactly one PR
```

- A milestone is a wave with an exit gate and a release target.
- An epic is one workstream and one GitHub epic issue.
- A story is a coherent, testable slice and one GitHub sub-issue.
- A leaf is the smallest shippable change and one PR. Plan for ≤350 changed
  lines; the hard cap is 400. Above 400 it is not a leaf.
- A story with three or more leaves gets a dedicated `xx.y.99 — Story gate`
  leaf. Smaller stories fold the gate into the final leaf.

| Milestone | Theme | Release | Exit gate |
| --- | --- | --- | --- |
| M0 | Execution substrate | — | Contracts, harnesses, gates, pilot |
| M1 | Contracts | v0.2 | Encoding, settings, commands, primitives |
| M2 | Documents and tabs | v0.3 | Three docs, tabs, undo, save-all, restore |
| M3 | Navigation | v0.3 | Palette, quick open, find, outline |
| M4 | Workspace | v0.4 | Lazy tree, file ops, watcher, search |
| M5 | Editor | v0.5 | Modes, focus, formatting, live styling |
| M6 | Markdown | v0.5 | Parser migration, math, Mermaid, images |
| M7 | Preview | v0.5 | Scroll sync, tasks, read mode |
| M8 | Settings and export | v0.5 | Settings, typography, export, print |
| M9 | OS and release | v1.0 | Menus, associations, updater, audit |

If this table and [`ROADMAP.md`](ROADMAP.md) disagree, ROADMAP wins; raise a
`spec-change` instead of following the table. GitHub issues are the source of
truth for execution state. A seed manifest may
exist only to create issues reproducibly; once created, issue bodies, labels,
comments, and PRs are canonical.

## 3. Labels and Project fields

Labels:

| Label | Meaning |
| --- | --- |
| `type:epic` / `type:story` / `type:task` | Hierarchy |
| `wave:0` … `wave:9` | Milestone |
| `area:documents`, `area:workspace`, `area:markdown`, `area:editor`, `area:ui`, `area:ipc`, `area:release` | Ownership lane |
| `tier:T0` … `tier:T4` | Model tier required; T4 is review/authority only |
| `size:s` / `size:m` / `size:l` | Estimated changed lines |
| `risk:low` / `risk:medium` / `risk:high` | Review depth |
| `security-review` | Sanitizer, CSP, paths, watcher, file operations |
| `design-change` | Requires approved design issue and human notification |
| `spec-change` | Changes behavior described in `PRODUCT.md` |
| `contract-change` | Changes a frozen contract in `CONTRACTS.md`; requires T4 review |
| `needs-human` | A human checklist item is attached |
| `blocked` / `ready` / `in-progress` | Workflow state: dependency, claimable, claimed |

Project fields: `Status`, `Wave`, `Epic`, `Tier`, `Estimate`, `Gate`, `Blocked by`.
Leaf workers are T0–T3; T4 is the orchestrator, epic architect, and security
reviewer. A T2 leaf escalates to a T3 rescue implementer, then to a human.

## 4. Issue body contract

Every leaf must be self-contained. A worker starts with fresh context and must
not need this conversation.

```md
## Goal
One user-visible or contract-visible outcome.
## Parent and dependencies
EP-xx / xx.y; blocked_by: xx.y.z.
## Contract slice
Only the frozen types, commands, events, and errors this issue may use.
## Files allowed
Exact paths. Anything else is out of scope.
## Invariants
AGENTS.md plus the relevant PRODUCT/UX/DESIGN/SECURITY/KEYBOARD sections:
filesystem access stays in Rust; Markdown is sanitized; semantic tokens only;
encoding and line endings round-trip; keyboard defaults hold.
## Acceptance criteria
- [ ] Behavior, including failure and empty states.
- [ ] Accessibility and keyboard path for UI.
- [ ] Docs updated.
## ATIDs and test map
AT-xx.y.z-1: statement.
  test: src/__tests__/foo.test.ts > "AT-xx.y.z-1: ..."
## Evidence
- command + output tail
- diff: N lines
- screenshot path (UI)
- reviewer verdict
## Tier and review
Tier: T0–T3. Reviewer: T3/T4.
## Size guard
Estimated changed lines: N (plan ≤350; hard cap 400).
351–400 needs a recorded size note in the issue; never merge above 400.
## Out of scope
Explicit exclusions.
```

Epics and stories use the same skeleton without an implementation test map; they
carry the integration test map (`SAT`/`EAT`) that proves the children together.

## 5. Acceptance Test IDs

Every leaf gets one to three **Acceptance Test IDs**:

```text
AT-02.1.4-1  Opening a file while the active document is dirty saves it first.
AT-02.1.4-2  Saving document A while editing B does not mark B saved.
```

Rules:

- The ATID is part of the test name: `it("AT-02.1.4-1: ...", ...)`.
- Stories use `describe("SAT-xx.y: ...")`; epics use
  `describe("EAT-EP-xx: ...")`. G5/G6 fail when the matching tests are missing.
- `npm run check:atids -- --github` checks all three prefixes and fails on missing coverage. Run it at G5/G6, not on every leaf PR.
- Stories add `SAT-xx.y` tests that prove cross-leaf integration.
- Epics add `EAT-EP-xx` tests that prove the story set end to end.
- The traceability chain is `ATID → SAT → EAT → release checklist`.

ATIDs are stable. If behavior changes, add a new ATID; do not rename a shipped
one without a `spec-change` issue.

## 6. Gates

| Gate | Runs when | Required evidence |
| --- | --- | --- |
| G0 Ready | Before claim | Readiness linter passes; blockers closed; plan ≤350, or 351–400 with a size note |
| G1 Red | Before implementation | The ATID test fails for the right reason |
| G2 Green | Before review | Focused tests, typecheck, lint, size pass |
| G3 Review | Before merge | Reviewer verdict `APPROVE`; no security or contract drift |
| G4 Merge | Merge queue | Rebase + full `npm run verify` on the queue head |
| G5 Story | All leaves closed | SAT tests, story E2E, docs, flag flip, story review |
| G6 Epic | All stories closed | Full verify, E2E, desktop MCP, a11y, perf, epic review |
| G7 Program | All epics closed | Release checklist, signed builds, human checklist complete |

### Leaf pipeline

1. Readiness linter passes and the issue is labelled `ready`.
2. Claim atomically: assign the issue to the orchestrator, set Project
   `Status: Claimed`, add `in-progress`; create `feat/<id>-<slug>` from
   `origin/main`. A claim with no commit or comment for 60 minutes returns to
   `Ready`; no two workers may hold the same issue.
3. Load the context pack: issue body, contract slice, allowed files, two
   analogous examples, test commands, and `AGENTS.md` plus the relevant
   PRODUCT/UX/DESIGN/SECURITY/KEYBOARD sections. Do not guess from the summary.
4. Add the failing ATID test. The test must fail for the stated reason.
5. Implement the smallest change that passes.
6. Run the fast lane: focused test, typecheck, lint, `npm run check:size`.
7. Run the leaf reviewer. The reviewer checks spec, test quality, contracts,
   security, size, docs, and UX evidence.
8. On `CHANGES`, fix and re-review. Two rejections escalate the tier.
9. Enter the merge queue. Rebase, run `npm run verify`, merge by squash.
10. Post the evidence comment; close the issue; unblock dependents.

No leaf merges without an `APPROVE` verdict and a green merge queue.

### Story gate

1. Every leaf is closed; every ATID maps to a passing test.
2. The story integrator writes or runs `SAT-xx.y` tests and the story E2E flow.
3. The reviewer reads the integrated story diff, not just the leaf diffs.
4. Docs are updated; a feature flag is flipped only if the story owns one.
5. The story gate comment is posted and the story closes.

A failed story gate creates fix leaves. The story stays open. High-risk stories
(document model, parser migration, watcher, file operations) may use an
integration branch; low-risk stories merge to `main` behind a flag or as
additive changes.

### Epic gate

All stories are closed. Run `npm run verify`, `npm run test:e2e`, a desktop MCP
smoke flow via `npm run dev:agent` (debug build only), axe and keyboard checks,
and the performance benchmark against the recorded baseline. A T4 reviewer signs off. Generate the `needs-human` checklist
for the wave. The epic closes only when the gate is green.

### Program gate

All epics are closed. Run the release checklist in
[`RELEASING.md`](RELEASING.md), produce signed/development artifacts, and attach
the completed `needs-human` checklists. The release is blocked until every
human item is checked.

## 7. Model routing

The orchestrator never implements; it routes. Workers start fresh per leaf.

| Role | Tier | Default class | Owns |
| --- | --- | --- | --- |
| Orchestrator | T4 | Best reasoning | Scheduling, locks, merge queue, escalation |
| Epic architect | T4 | Best reasoning | Contracts, ADRs, epic gate, security/perf review |
| Story integrator | T3 | High thinking | Story expansion, SAT tests, story gate |
| Test author | T3 | High thinking | ATID/SAT/EAT tests and fixtures |
| Leaf worker, mechanical | T0 | Free/fast | Docs, renames, simple components, fixtures |
| Leaf worker, standard | T1 | Free/mid | Normal feature leaves with clear patterns |
| Leaf worker, complex | T2 | High thinking | Document model, editor state, parser, watcher, sanitizer, a11y |
| Leaf worker, rescue | T3 | High thinking | T2 escalation rescue; then a human |
| Leaf reviewer | T3 | High thinking | Spec, tests, size, contracts, docs, UX |
| Security reviewer | T4 | Best reasoning | Sanitizer, CSP, paths, watcher, file operations |
| Docs writer | T0/T1 | Free/mid | PRODUCT/FEATURES/UX/DESIGN updates |
| Explorer | T0/T1 | Free/fast | File and symbol discovery |

Escalation triggers:

- Two failed test cycles or two reviewer rejections → next tier or split.
- Diff >400 lines → split; never merge.
- Any contract, sanitizer, CSP, path, watcher, or file-operation change → T2+
  implementation and T4 security review.
- Ambiguous acceptance criteria → story integrator rewrites the issue; do not
  guess.

## 8. Parallelism and locks

Maximum four workers and two reviewers:

- 2 × T0/T1, 1 × T2 complex, 1 × test/docs worker
- 1 × T3 leaf/story reviewer, 1 × T4 security/epic reviewer

Lanes:

| Lane | Files | Concurrency |
| --- | --- | --- |
| Rust commands | `src-tauri/src/commands/**` | 1, including `commands/mod.rs` |
| Renderer state | `src/stores/**`, `src/hooks/**` | 1 |
| UI | `src/components/**`, `src/styles/**` | 2, primitives serialized |
| Features | `src/features/{documents,workspace,search,markdown,settings,command}/**` | 1 each |
| Markdown | `src/lib/markdown.ts`, preview renderers | 1 |
| IPC and contracts | `src/lib/ipc.ts`, `src-tauri/src/lib.rs`, `src-tauri/src/models.rs`, `src/types/contracts.ts` | 1 |
| Config and capabilities | `package.json`, Cargo/Tauri config, `capabilities/**`, `AGENTS.md`, `.github/**`, `scripts/**` | 1 |
| Docs and tests | `docs/**`, `test/**`, `src/__tests__/**` | parallel |

Shared files are locks. The scheduler only picks leaves with disjoint locks. The
merge queue merges one PR at a time; after each merge, active branches rebase.
Conflicts are resolved by the story integrator, not by the leaf worker.

## 9. Evidence ledger

Every leaf and gate posts a structured comment:

```md
### Evidence
- ATIDs: AT-02.1.4-1, AT-02.1.4-2
- Commands: `npx vitest run src/__tests__/store.test.ts -t "AT-02.1.4"` → pass;
  `npm run check:size` → 312 lines
- Diff: 312 changed lines (add 240 / delete 72)
- Screenshot: `docs/design/screenshots/...` (UI only)
- Reviewer: APPROVE, no findings
- Docs: `docs/FEATURES.md` updated
```

The orchestrator reads evidence, not diffs. If a leaf cannot produce this
comment, it is not done.

## 10. Failure policy

- Two failed test cycles: escalate one tier.
- Two `CHANGES` verdicts: escalate or split.
- Diff over 400: split before merge.
- Missing decision: create a `decision` issue, label it `blocked`, notify the
  human, and move to an independent leaf.
- CI flake: quarantine with an issue; never raise timeouts. After three failed
  attempts at the highest tier, stop, re-plan, and notify the human.
- Do not merge partial work without a flag.

## 11. Human checklist

`needs-human` issues are generated at each epic gate. They are non-blocking
during development and blocking at the release gate. Typical items:

- Visual review of light/dark/narrow screenshots plus final copy and design.
- macOS/Windows/Linux smoke test for dialogs, menus, watcher, print, and one
  destructive file operation on a disposable workspace.
- Screen-reader pass (VoiceOver/NVDA/Orca).
- Signing, notarization, and update round-trip.

## 12. Commands

These commands are delivered by M0 leaves 00.1.2–00.1.5, 00.4.1–00.4.3, and
00.5.1–00.5.7. A wave cannot start until the commands it needs exist. All M0
bootstrap leaves are exempt from commands not yet delivered; use `git diff
--numstat` for size and reviewer inspection until `check:size` lands.

```bash
npm run verify          # required full gate
npm run test:e2e        # renderer/user-flow changes
npm run check:size      # PR size guard (≤400)
npm run check:file-size # 500-line coding-file guard
npm run check:atids -- --github          # ATID coverage at G5/G6
npm run check:issue-ready -- --issue <n> # or --file <path>
npm run check:evidence -- --pr <n>       # structured evidence at G3
npm run test:scripts    # script unit tests
npm run seed:labels     # create/update GitHub labels
npm run seed:milestones # create/update milestones
```

## 13. Definition of done

A leaf is done only when:

- The ATID test exists, failed first, now passes, and `npm run verify` passes.
- UI leaves pass `npm run test:e2e`, include a screenshot, and have a keyboard
  path, visible focus, and light/dark/narrow checks.
- Security-sensitive leaves have a T4 security verdict.
- The diff is ≤400 lines (target ≤350) and the evidence comment is complete.
- No coding file exceeds 500 lines; `npm run check:file-size` passes and a
  baselined file has not grown. Split leaves #71–#73 remove the baseline.
- Docs are updated and the reviewer verdict is `APPROVE`.
- The PR is merged and the issue is closed.

A story is done when SAT tests, E2E, docs, and story review pass. An epic is
done when its gate passes and its human checklist is generated. The program is
done when every epic and the release checklist are complete.
