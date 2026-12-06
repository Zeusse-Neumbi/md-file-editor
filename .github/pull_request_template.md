## What changed

<!-- One or two sentences. Link the issue if there is one. -->

## How to verify

<!-- Commands or steps a reviewer can run. For UI changes, describe the flow and attach a screenshot. -->

## Diff size

<!-- Paste `npm run check:size` output. Hard cap: 400 changed lines. -->

## Agent notes

<!-- If an agent produced this change: which checks ran, what was driven with Tauri MCP, and any known gaps. Use the evidence schema in docs/EXECUTION.md §9 for the completion comment. -->

## Checklist

- [ ] `npm run check:size` is at or under 400 changed lines
- [ ] `npm run verify` passes
- [ ] New behavior has tests at the lowest appropriate layer
- [ ] `docs/PRODUCT.md` updated if behavior changed
- [ ] `docs/ARCHITECTURE.md` updated if the IPC contract changed
- [ ] UI changes include a screenshot or verified flow
- [ ] No build output, secrets, local paths, or lockfile hand-edits committed
