import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { chooseTier, escalate, formatRouterDecision, REVIEW_TIER } from "./router.mjs";

describe("model router", () => {
  it("AT-00.5.2-1: escalates on evidence and never downgrades", () => {
    assert.deepEqual(chooseTier({ class: "mechanical" }).tier, "T0");
    assert.equal(chooseTier({ class: "standard" }).tier, "T1");
    assert.equal(chooseTier({ class: "complex" }).tier, "T2");
    assert.equal(chooseTier({ class: "critical" }).tier, "T3");

    assert.equal(chooseTier({ class: "mechanical" }, { failedCycles: 2 }).tier, "T1");
    assert.equal(chooseTier({ class: "standard" }, { reviewRejections: 2 }).tier, "T2");
    assert.equal(chooseTier({ class: "standard" }, { diffLines: 401 }).tier, "T2");
    assert.equal(chooseTier({ class: "standard" }, { currentTier: "T2" }).tier, "T2");
    assert.equal(chooseTier({ class: "mechanical" }, { currentTier: "T1" }).tier, "T1");
    assert.equal(chooseTier({ tier: "T3" }, { failedCycles: 2 }).tier, "T3");
    assert.equal(chooseTier({ class: "standard" }, { currentTier: "T2" }).escalated, true);
  });

  it("raises security and contract work to the minimum review tier", () => {
    const security = chooseTier({ class: "mechanical", security: true });
    assert.equal(security.tier, "T2");
    assert.equal(security.reviewTier, "T4");
    assert.equal(security.escalated, true);
    assert.equal(chooseTier({ class: "mechanical" }, { securityLabel: true }).tier, "T2");

    const contract = chooseTier({ class: "standard", contractChange: true });
    assert.equal(contract.tier, "T3");
    assert.equal(contract.reviewTier, "T4");
    assert.equal(chooseTier({ class: "standard" }, { contractChange: true }).tier, "T3");
  });

  it("handles authority and invalid tiers without returning an unknown value", () => {
    const authority = chooseTier({ tier: "T4" });
    assert.equal(authority.tier, "T3");
    assert.match(authority.reasons.join(","), /authority-tier-clamped/);

    const invalid = chooseTier({ tier: "T9" });
    assert.equal(invalid.tier, "T2");
    assert.match(invalid.reasons.join(","), /invalid-tier/);
  });

  it("marks a diff over 400 as a split requirement", () => {
    const decision = chooseTier({ class: "standard" }, { diffLines: 401 });
    assert.equal(decision.mustSplit, true);
    assert.match(formatRouterDecision(decision), /split required/);
  });

  it("maps every implementation tier to a review tier", () => {
    for (const tier of ["T0", "T1", "T2", "T3"]) {
      assert.ok(REVIEW_TIER[tier], tier);
    }
    assert.equal(escalate("T0"), "T1");
    assert.equal(escalate("T3"), "T3");
  });

  it("formats the decision for the orchestrator log", () => {
    assert.match(formatRouterDecision(chooseTier({ class: "standard" })), /T1.*base tier/);
  });
});
