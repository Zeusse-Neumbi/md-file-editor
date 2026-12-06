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

describe("issue-readiness", () => {
  it("AT-00.4.2-1: accepts a complete leaf body and rejects an incomplete one", () => {
    assert.equal(validateIssueBody(VALID).valid, true);
    const incomplete = validateIssueBody(VALID.replace("## Out of scope", "## Later"));
    assert.equal(incomplete.valid, false);
    assert.match(incomplete.errors.join("\n"), /missing section: ## Out of scope/);
  });

  it("accepts a complete leaf body", () => {
    const result = validateIssueBody(VALID);
    assert.deepEqual(result, { valid: true, errors: [] });
    assert.match(formatReadinessReport("00.1.1", result), /ready/);
  });

  it("rejects missing sections", () => {
    const result = validateIssueBody(VALID.replace("## Out of scope", "## Later"));
    assert.equal(result.valid, false);
    assert.match(result.errors.join("\n"), /missing section: ## Out of scope/);
  });

  it("rejects an oversized estimate", () => {
    const result = validateIssueBody(VALID.replace("120", "401"));
    assert.equal(result.valid, false);
    assert.match(result.errors.join("\n"), /exceeds the 400-line cap/);
  });

  it("rejects placeholders", () => {
    const result = validateIssueBody(`${VALID}\nTODO\n`);
    assert.equal(result.valid, false);
    assert.match(result.errors.join("\n"), /placeholder/);
  });

  it("requires at least one checklist item", () => {
    const result = validateIssueBody(
      VALID.replace("- [ ] The thing works.", "The thing works.").replace(
        "- [ ] Failure leaves state unchanged.",
        "Failure leaves state unchanged.",
      ),
    );
    assert.equal(result.valid, false);
    assert.match(result.errors.join("\n"), /checklist/);
  });
});
