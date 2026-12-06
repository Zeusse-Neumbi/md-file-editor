import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const dir = join(dirname(fileURLToPath(import.meta.url)), "../../.github/ISSUE_TEMPLATE");

const FORMS = [
  "epic.yml",
  "story.yml",
  "leaf_task.yml",
  "design_change.yml",
  "spec_change.yml",
  "decision.yml",
];

const LEAF_SECTIONS = [
  "Goal",
  "Parent and dependencies",
  "Contract slice",
  "Files allowed",
  "Invariants",
  "Acceptance criteria",
  "ATIDs and test map",
  "Evidence",
  "Tier and review",
  "Size guard",
  "Out of scope",
];

describe("issue forms", () => {
  it("AT-00.1.4-1: ships every form with the required fields", () => {
    for (const file of FORMS) {
      const body = readFileSync(join(dir, file), "utf8");
      assert.match(body, /^name:/m, file);
      assert.match(body, /^description:/m, file);
      assert.match(body, /^title:/m, file);
      assert.match(body, /^labels:/m, file);
      assert.match(body, /^body:/m, file);
    }

    const leaf = readFileSync(join(dir, "leaf_task.yml"), "utf8");
    for (const section of LEAF_SECTIONS) {
      assert.ok(leaf.includes(`label: ${section}`), `leaf form missing ${section}`);
    }

    for (const file of ["design_change.yml", "spec_change.yml"]) {
      const body = readFileSync(join(dir, file), "utf8");
      assert.match(body, /type: checkboxes/, file);
      assert.match(body, /required: true/, file);
      assert.match(body, /approved/i, file);
    }
  });
});
