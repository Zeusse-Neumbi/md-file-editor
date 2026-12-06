import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatEvidenceReport, validateEvidence } from "./evidence.mjs";

const VALID = `### Evidence
- ATIDs: AT-00.4.3-1
- Commands:
  - \`node --test scripts/lib/evidence.test.mjs\` -> pass
- Diff: 180 changed lines
- Screenshot: docs/design/screenshots/evidence.png
- Reviewer: APPROVE
- Docs: docs/FEATURES.md updated
`;

describe("evidence ledger", () => {
  it("AT-00.4.3-1: rejects missing test output, diff, or reviewer verdict", () => {
    assert.deepEqual(validateEvidence(VALID), { valid: true, errors: [] });
    assert.match(formatEvidenceReport("00.4.3", { valid: true, errors: [] }), /complete/);

    const noCommands = validateEvidence(
      `${VALID.replace("-> pass", "")}The command should pass.\n`,
    );
    assert.equal(noCommands.valid, false);
    assert.match(noCommands.errors.join("\n"), /-> pass/);

    const noReviewer = validateEvidence(VALID.replace("Reviewer: APPROVE", ""));
    assert.equal(noReviewer.valid, false);
    assert.match(noReviewer.errors.join("\n"), /Reviewer/);

    const changes = validateEvidence(VALID.replace("Reviewer: APPROVE", "Reviewer: CHANGES"));
    assert.equal(changes.valid, false);
    assert.match(changes.errors.join("\n"), /cannot merge/);

    const oversized = validateEvidence(VALID.replace("180", "401"));
    assert.equal(oversized.valid, false);
    assert.match(oversized.errors.join("\n"), /exceeds/);
  });

  it("requires a screenshot for UI leaves", () => {
    const result = validateEvidence(
      VALID.replace("- Screenshot: docs/design/screenshots/evidence.png\n", ""),
      { ui: true },
    );
    assert.equal(result.valid, false);
    assert.match(result.errors.join("\n"), /Screenshot/);

    const placeholder = validateEvidence(
      VALID.replace("docs/design/screenshots/evidence.png", "none"),
      { ui: true },
    );
    assert.equal(placeholder.valid, false);
    assert.match(placeholder.errors.join("\n"), /Screenshot path/);
  });
});
