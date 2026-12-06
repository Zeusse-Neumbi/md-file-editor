import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computeSize, formatSizeReport, isExcluded, parseNumstat } from "./pr-size.mjs";

describe("pr-size", () => {
  it("parses numstat output", () => {
    const changes = parseNumstat("10\t2\tsrc/a.ts\n-\t-\tpublic/icon.png\n");
    assert.deepEqual(changes, [
      { path: "src/a.ts", added: 10, deleted: 2, binary: false },
      { path: "public/icon.png", added: 0, deleted: 0, binary: true },
    ]);
  });

  it("excludes lockfiles, screenshots, icons, and build output", () => {
    for (const path of [
      "package-lock.json",
      "src-tauri/Cargo.lock",
      "docs/design/screenshots/a.png",
      "test/e2e/screenshots/a.png",
      "src-tauri/icons/icon.png",
      "public/icon.png",
      "dist/index.html",
    ]) {
      assert.equal(isExcluded(path), true, path);
    }
    assert.equal(isExcluded("src/lib/ipc.ts"), false);
    assert.equal(isExcluded("package-lock.json.bak"), false);
  });

  it("computes added plus deleted and flags the cap", () => {
    const result = computeSize(
      parseNumstat("200\t100\tsrc/a.ts\n50\t25\ttest/a.test.ts\n5\t5\tpackage-lock.json"),
      { limit: 400 },
    );
    assert.equal(result.added, 250);
    assert.equal(result.deleted, 125);
    assert.equal(result.total, 375);
    assert.equal(result.overLimit, false);
    assert.deepEqual(result.excluded, ["package-lock.json"]);
  });

  it("AT-00.1.3-1: fails at 401 lines and passes at 400", () => {
    const over = computeSize(parseNumstat("300\t101\tsrc/a.ts"), { limit: 400 });
    const atCap = computeSize(parseNumstat("300\t100\tsrc/a.ts"), { limit: 400 });
    assert.equal(over.overLimit, true);
    assert.equal(atCap.overLimit, false);
    assert.match(formatSizeReport(over), /FAIL: over the 400-line cap by 1/);
  });

  it("fails an unexpected binary outside the asset exclusions", () => {
    const unexpected = computeSize(parseNumstat("-\t-\tsrc/assets/icon.png"), { limit: 400 });
    assert.equal(unexpected.unexpectedBinary, true);
    assert.equal(unexpected.overLimit, true);
    assert.match(formatSizeReport(unexpected), /binary files outside/);

    const allowed = computeSize(parseNumstat("-\t-\tpublic/icon.png"), { limit: 400 });
    assert.equal(allowed.unexpectedBinary, false);
    assert.equal(allowed.overLimit, false);
  });

  it("sorts the largest files first", () => {
    const result = computeSize(parseNumstat("10\t1\tsrc/a.ts\n200\t1\tsrc/b.ts"), { limit: 400 });
    assert.equal(result.files[0].path, "src/b.ts");
  });
});
