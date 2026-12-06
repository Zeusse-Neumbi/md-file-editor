import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LABELS, seedLabels } from "../seed-labels.mjs";
import { MILESTONES, seedMilestones } from "../seed-milestones.mjs";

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
  "in-progress",
  ...Array.from({ length: 10 }, (_, index) => `wave:${index}`),
];

function fakeLabelsExec(existingNames) {
  const calls = [];
  const exec = (_command, args) => {
    calls.push(args);
    if (args[0] === "label" && args[1] === "list") {
      return JSON.stringify(existingNames.map((name) => ({ name })));
    }
    return "";
  };
  return { calls, exec };
}

function fakeMilestonesExec(existingTitles) {
  const calls = [];
  const exec = (command, args) => {
    calls.push([command, ...args]);
    if (args[0] === "repo") return JSON.stringify({ nameWithOwner: "owner/repo" });
    if (args[0] === "api" && args[1] === "--paginate") {
      return JSON.stringify([existingTitles.map((title) => ({ title }))]);
    }
    return "";
  };
  return { calls, exec };
}

describe("issue operations seed", () => {
  it("AT-00.1.2-1: labels and milestones are complete, unique, and idempotent", () => {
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

    const first = fakeLabelsExec(["type:epic"]);
    seedLabels({ exec: first.exec, log: () => {} });
    assert.ok(first.calls.some((args) => args[0] === "label" && args[1] === "edit"));
    assert.ok(
      !first.calls.some(
        (args) => args[0] === "label" && args[1] === "create" && args[2] === "type:epic",
      ),
    );
    assert.ok(
      first.calls.some(
        (args) => args[0] === "label" && args[1] === "create" && args[2] === "ready",
      ),
    );

    const second = fakeLabelsExec(names);
    seedLabels({ exec: second.exec, log: () => {} });
    assert.equal(second.calls.filter((args) => args[1] === "create").length, 0);

    const milestones = fakeMilestonesExec([MILESTONES[0].title]);
    seedMilestones({ exec: milestones.exec, log: () => {} });
    assert.equal(
      milestones.calls.filter((args) => args.includes("POST")).length,
      MILESTONES.length - 1,
    );

    const all = fakeMilestonesExec(milestoneTitles);
    seedMilestones({ exec: all.exec, log: () => {} });
    assert.equal(all.calls.filter((args) => args.includes("POST")).length, 0);
  });
});
