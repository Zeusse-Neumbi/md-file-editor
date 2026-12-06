import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { describe, it } from "node:test";
import {
  countLines,
  evaluateFile,
  evaluateFiles,
  formatFileSizeReport,
  isCodingFile,
} from "./file-size.mjs";

describe("file-size", () => {
  it("AT-00.1.5-1: fails a new over-limit file and a baseline growth", () => {
    assert.equal(countLines(""), 0);
    assert.equal(countLines("one"), 1);
    assert.equal(countLines("one\ntwo\n"), 2);

    assert.equal(isCodingFile("src/lib/example.ts"), true);
    assert.equal(isCodingFile("src-tauri/src/lib.rs"), true);
    assert.equal(isCodingFile("src/styles/tokens.css"), true);
    assert.equal(isCodingFile("design/prototype/index.html"), false);
    assert.equal(isCodingFile("docs/PRODUCT.md"), false);

    assert.equal(evaluateFile("src/a.ts", 500).status, "ok");
    assert.equal(evaluateFile("src/a.ts", 501).status, "violation");

    const baseline = { "src/b.ts": 600 };
    assert.equal(evaluateFile("src/b.ts", 600, { baseline }).status, "baselined");
    assert.equal(evaluateFile("src/b.ts", 550, { baseline }).status, "baselined");
    assert.equal(evaluateFile("src/b.ts", 601, { baseline }).status, "regressed");
    assert.equal(evaluateFile("src/b.ts", 400, { baseline }).status, "ok");
  });

  it("reports baselined files and violations separately", () => {
    const summary = evaluateFiles(
      [
        { path: "src/a.ts", lines: 400 },
        { path: "src/b.ts", lines: 600 },
        { path: "src/c.ts", lines: 700 },
      ],
      { limit: 500, baseline: { "src/b.ts": 600 } },
    );
    assert.equal(summary.ok.length, 1);
    assert.equal(summary.baselined.length, 1);
    assert.equal(summary.violations.length, 1);
    assert.match(formatFileSizeReport(summary), /violations: 1/);
  });

  it("passes on the current repository baseline", () => {
    assert.doesNotThrow(() =>
      execFileSync("node", ["scripts/check-file-size.mjs"], {
        cwd: process.cwd(),
        stdio: "pipe",
      }),
    );
  });
});
