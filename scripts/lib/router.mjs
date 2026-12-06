/**
 * Pure model-tier router for the execution program.
 *
 * The orchestrator maps tiers to concrete model IDs; this module never knows a
 * vendor model name. Tiers escalate from evidence and never downgrade.
 */

export const TIERS = ["T0", "T1", "T2", "T3"];

export const REVIEW_TIER = {
  T0: "T3",
  T1: "T3",
  T2: "T3",
  T3: "T4",
};

export const CLASS_TIER = {
  mechanical: "T0",
  standard: "T1",
  complex: "T2",
  critical: "T3",
};

function indexOf(tier) {
  const index = TIERS.indexOf(tier);
  return index === -1 ? 0 : index;
}

export function escalate(tier) {
  const next = Math.min(indexOf(tier) + 1, TIERS.length - 1);
  return TIERS[next];
}

export function chooseTier(issue = {}, signals = {}) {
  let tier = issue.tier ?? CLASS_TIER[issue.class ?? "standard"] ?? "T1";
  const reasons = [];

  if (issue.security || signals.securityLabel) {
    if (indexOf(tier) < indexOf("T2")) tier = "T2";
    reasons.push("security-sensitive");
  }
  if (issue.contractChange || signals.contractChange) {
    if (indexOf(tier) < indexOf("T3")) tier = "T3";
    reasons.push("contract-change");
  }
  if (signals.currentTier && indexOf(signals.currentTier) > indexOf(tier)) {
    tier = signals.currentTier;
    reasons.push("sticky-escalation");
  }

  const triggers = [];
  if ((signals.failedCycles ?? 0) >= 2) triggers.push("two-failed-cycles");
  if ((signals.reviewRejections ?? 0) >= 2) triggers.push("two-review-rejections");
  if ((signals.diffLines ?? 0) > 400) triggers.push("diff-over-400");

  if (triggers.length > 0) {
    const next = escalate(tier);
    if (next !== tier) reasons.push(...triggers);
    tier = next;
  }

  const elevatedReview = Boolean(
    issue.security || signals.securityLabel || issue.contractChange || signals.contractChange,
  );

  return {
    tier,
    reviewTier: elevatedReview ? "T4" : (REVIEW_TIER[tier] ?? "T4"),
    escalated: tier !== (issue.tier ?? CLASS_TIER[issue.class ?? "standard"] ?? "T1"),
    reasons,
  };
}

export function formatRouterDecision(decision) {
  const reasons = decision.reasons.length > 0 ? decision.reasons.join(", ") : "base tier";
  return `${decision.tier} (review ${decision.reviewTier}) — ${reasons}`;
}
