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

function normalizeTier(value, reasons) {
  if (value === undefined) return undefined;
  if (value === "T4") {
    reasons.push("authority-tier-clamped");
    return "T3";
  }
  if (!TIERS.includes(value)) {
    reasons.push("invalid-tier-defaulted-to-T2");
    return "T2";
  }
  return value;
}

export function escalate(tier) {
  const next = Math.min(indexOf(tier) + 1, TIERS.length - 1);
  return TIERS[next];
}

export function chooseTier(issue = {}, signals = {}) {
  const reasons = [];
  const baseTier =
    normalizeTier(issue.tier, reasons) ?? CLASS_TIER[issue.class ?? "standard"] ?? "T1";
  let tier = baseTier;

  if (issue.security || signals.securityLabel) {
    if (indexOf(tier) < indexOf("T2")) tier = "T2";
    reasons.push("security-sensitive");
  }
  if (issue.contractChange || signals.contractChange) {
    if (indexOf(tier) < indexOf("T3")) tier = "T3";
    reasons.push("contract-change");
  }
  const currentTier = normalizeTier(signals.currentTier, reasons);
  if (currentTier && indexOf(currentTier) > indexOf(tier)) {
    tier = currentTier;
    reasons.push("sticky-escalation");
  }

  const mustSplit = (signals.diffLines ?? 0) > 400;
  const triggers = [];
  if ((signals.failedCycles ?? 0) >= 2) triggers.push("two-failed-cycles");
  if ((signals.reviewRejections ?? 0) >= 2) triggers.push("two-review-rejections");
  if (mustSplit) triggers.push("diff-over-400");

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
    escalated: tier !== baseTier,
    mustSplit,
    reasons,
  };
}

export function formatRouterDecision(decision) {
  const reasons = decision.reasons.length > 0 ? decision.reasons.join(", ") : "base tier";
  const split = decision.mustSplit ? " — split required" : "";
  return `${decision.tier} (review ${decision.reviewTier}) — ${reasons}${split}`;
}
