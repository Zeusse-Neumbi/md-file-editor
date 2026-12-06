import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { describe, it } from "node:test";
import {
  extractAtids,
  findMissingAtids,
  findOrphanAtids,
  formatCoverageReport,
  stripCommentLines,
  summarizeCoverage,
} from "./atid.mjs";

function runCli(args) {
  try {
    execFileSync("node", ["scripts/check-at-coverage.mjs", ...args], {
      cwd: process.cwd(),
      stdio: "pipe",
    });
    return 0;
  } catch (error) {
    return error.status;
  }
}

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

  it("AT-00.4.1-1: finds missing and orphaned IDs, ignoring comments", () => {
    const issues = ["AT-1-1", "AT-1-2", "SAT-1"];
    const tests = ["it('AT-1-1', ...)", "it('AT-9-9', ...)"];
    assert.deepEqual(findMissingAtids(issues, tests), ["AT-1-2", "SAT-1"]);
    assert.deepEqual(findOrphanAtids(issues, tests), ["AT-9-9"]);
    assert.deepEqual(findMissingAtids(["AT-1-1"], ["// TODO add test for AT-1-1"]), ["AT-1-1"]);
    assert.equal(stripCommentLines("// AT-1-1\nit('AT-1-1')").includes("//"), false);
  });

  it("counts only expected IDs as covered", () => {
    const summary = summarizeCoverage(["AT-1-1"], ["it('AT-1-1')", "it('AT-9-9')"]);
    assert.equal(summary.expected, 1);
    assert.equal(summary.covered, 1);
    assert.deepEqual(summary.orphans, ["AT-9-9"]);
    assert.match(formatCoverageReport(summary), /1\/1 found/);
  });

  it("fails the CLI on a missing ID and passes when covered", () => {
    assert.equal(
      runCli([
        "--issues-json",
        "test/fixtures/atids/issues.json",
        "--tests",
        "test/fixtures/atids/tests",
      ]),
      0,
    );
    assert.equal(
      runCli([
        "--issues-json",
        "test/fixtures/atids/missing.json",
        "--tests",
        "test/fixtures/atids/tests",
      ]),
      1,
    );
  });
});
