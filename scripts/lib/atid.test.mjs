import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { extractAtids, findMissingAtids, findOrphanAtids, formatCoverageReport } from "./atid.mjs";

describe("atid", () => {
  it("extracts AT, SAT, and EAT IDs", () => {
    const text = `
      AT-02.1.4-1: opening a file saves first.
      SAT-02.1 proves the story.
      EAT-EP-02 proves the epic.
      Duplicate AT-02.1.4-1.
    `;
    assert.deepEqual(extractAtids(text), ["AT-02.1.4-1", "EAT-EP-02", "SAT-02.1"]);
  });

  it("does not match unrelated hyphenated text", () => {
    assert.deepEqual(extractAtids("A test with AT-tention and SAT-isfaction."), []);
  });

  it("AT-00.4.1-1: finds missing and orphaned IDs", () => {
    const issues = ["AT-1-1", "AT-1-2", "SAT-1"];
    const tests = ["it('AT-1-1', ...)", "it('AT-9-9', ...)"];
    assert.deepEqual(findMissingAtids(issues, tests), ["AT-1-2", "SAT-1"]);
    assert.deepEqual(findOrphanAtids(issues, tests), ["AT-9-9"]);
  });

  it("formats a report", () => {
    const report = formatCoverageReport({
      expected: 3,
      covered: 2,
      missing: ["AT-1-2"],
      orphans: [],
    });
    assert.match(report, /2\/3 found/);
    assert.match(report, /missing: 1/);
  });
});
