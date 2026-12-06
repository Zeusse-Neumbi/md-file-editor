import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LABELS } from "../seed-labels.mjs";
import { MILESTONES } from "../seed-milestones.mjs";

const REQUIRED_LABELS = [
  "type:epic",
  "type:story",
  "type:task",
  "tier:T0",
  "tier:T1",
  "tier:T2",
  "tier:T3",
  "tier:T4",
  "size:s",
  "size:m",
  "size:l",
  "risk:low",
  "risk:medium",
  "risk:high",
  "security-review",
  "contract-change",
  "design-change",
  "spec-change",
  "needs-human",
  "blocked",
  "ready",
  ...Array.from({ length: 10 }, (_, index) => `wave:${index}`),
];

describe("issue operations seed", () => {
  it("AT-00.1.2-1: labels and milestones are complete and unique", () => {
    const names = LABELS.map((label) => label.name);
    assert.equal(new Set(names).size, names.length, "duplicate label names");
    for (const name of REQUIRED_LABELS) {
      assert.ok(names.includes(name), `missing label ${name}`);
    }
    for (const label of LABELS) {
      assert.match(label.color, /^[0-9a-f]{6}$/i, label.name);
      assert.ok(label.description.length > 0, label.name);
    }

    const milestoneTitles = MILESTONES.map((milestone) => milestone.title);
    assert.equal(new Set(milestoneTitles).size, milestoneTitles.length);
    assert.equal(milestoneTitles.length, 10);
    for (let index = 0; index < 10; index += 1) {
      assert.ok(
        milestoneTitles.some((title) => title.startsWith(`M${index} `)),
        `missing milestone M${index}`,
      );
    }
  });
});
