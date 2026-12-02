---
description: Reproduce and fix a failing GitHub Actions run
---

Find the failing run with `gh run list --limit 5`, inspect it with
`gh run view <id> --log-failed`, reproduce locally with `npm run verify`, fix the cause, and
rerun. Report the root cause and the command output that proves the fix.
