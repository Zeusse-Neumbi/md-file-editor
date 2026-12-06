import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatReadinessReport, validateIssueBody } from "./issue-readiness.mjs";

const VALID = `## Goal
Ship the thing.

## Parent and dependencies
EP-00 / 00.1; blocked_by: none.

## Contract slice
Document, SaveStatus.

## Files allowed
src/lib/example.ts

## Acceptance criteria
- [ ] The thing works.
- [ ] Failure leaves state unchanged.

## ATIDs and test map
AT-00.1.1-1: the thing works.
test: src/__tests__/example.test.ts > "AT-00.1.1-1: ..."

## Evidence
- command output

## Tier and review
Tier: T1. Reviewer: T3.

## Size guard
Estimated changed lines: 120.

## Out of scope
Other things.
`;

function errorsFor(body) {
  return validateIssueBody(body).errors.join("\n");
}

describe("issue-readiness", () => {
  it("AT-00.4.2-1: accepts a complete leaf body and rejects an incomplete one", () => {
    assert.equal(validateIssueBody(VALID).valid, true);
    const incomplete = validateIssueBody(VALID.replace("## Out of scope", "## Later"));
    assert.equal(incomplete.valid, false);
    assert.match(
      errorsFor(VALID.replace("## Out of scope", "## Later")),
      /missing section: ## Out of scope/,
    );
  });

  it("rejects a missing or fake ATID", () => {
    const noAtid = VALID.replace("AT-00.1.1-1: the thing works.", "The thing works.").replace(
      'test: src/__tests__/example.test.ts > "AT-00.1.1-1: ..."',
      "test: src/__tests__/example.test.ts",
    );
    assert.match(errorsFor(noAtid), /missing ATID/);

    const fake = VALID.replace(
      "AT-00.1.1-1: the thing works.",
      "AT-tention is not an ATID.",
    ).replace('test: src/__tests__/example.test.ts > "AT-00.1.1-1: ..."', "test: example");
    assert.match(errorsFor(fake), /missing ATID/);
  });

  it("rejects an oversized estimate and warns above the planning target", () => {
    assert.match(errorsFor(VALID.replace("120", "401")), /exceeds the 400-line cap/);

    const warning = validateIssueBody(VALID.replace("120", "351"));
    assert.equal(warning.valid, true);
    assert.equal(warning.warnings.length, 1);
    assert.match(formatReadinessReport("00.1.1", warning), /ready with warnings/);
  });

  it("rejects placeholders case-insensitively", () => {
    const result = validateIssueBody(`${VALID}\ntodo: fill this in\n`);
    assert.equal(result.valid, false);
    assert.match(result.errors.join("\n"), /placeholder/);
  });

  it("matches headings, not section names in prose", () => {
    const result = validateIssueBody(
      VALID.replace("## Out of scope", "Mention Out of scope in prose."),
    );
    assert.equal(result.valid, false);
    assert.match(result.errors.join("\n"), /missing section: ## Out of scope/);
  });

  it("accepts checked checklist items and requires at least one item", () => {
    assert.equal(validateIssueBody(VALID.replaceAll("- [ ]", "- [X]")).valid, true);
    const noChecklist = VALID.replace("- [ ] The thing works.", "The thing works.").replace(
      "- [ ] Failure leaves state unchanged.",
      "Failure leaves state unchanged.",
    );
    assert.match(errorsFor(noChecklist), /checklist/);
  });
});
