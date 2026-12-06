/**
 * Validate the structured evidence comment required by docs/EXECUTION.md §9.
 */

const REQUIRED_FIELDS = ["ATIDs", "Commands", "Diff", "Reviewer", "Docs"];

function normalize(text) {
  return (text ?? "").replace(/^### /gm, "### ");
}

function hasField(text, field) {
  const pattern = new RegExp(`^-\\s*${field}\\s*:`, "im");
  return pattern.test(text);
}

export function validateEvidence(text, { ui = false } = {}) {
  const body = normalize(text);
  const errors = [];

  if (!/^###\s*Evidence\s*$/m.test(body)) {
    errors.push("missing '### Evidence' heading");
  }

  for (const field of REQUIRED_FIELDS) {
    if (!hasField(body, field)) errors.push(`missing field: ${field}`);
  }

  if (!/\bAT-(?:[A-Za-z0-9]+[.-])*[A-Za-z0-9]+\b/.test(body)) {
    errors.push("ATIDs must include at least one AT- identifier");
  }

  if (!/->\s*(pass|fail)\b/i.test(body) && !/\b(pass|fail)\b/i.test(body)) {
    errors.push("Commands must include a pass or fail result");
  }

  const diff = /Diff:\s*(\d+)\s*changed lines/i.exec(body);
  if (!diff) {
    errors.push("Diff must state 'N changed lines'");
  } else if (Number.parseInt(diff[1], 10) > 400) {
    errors.push(`Diff ${diff[1]} exceeds the 400-line cap`);
  }

  const reviewer = /Reviewer:\s*(APPROVE|CHANGES|PENDING)\b/i.exec(body);
  if (!reviewer) errors.push("Reviewer must be APPROVE, CHANGES, or PENDING");
  if (reviewer && reviewer[1].toUpperCase() === "CHANGES") {
    errors.push("Reviewer verdict is CHANGES; the leaf cannot merge");
  }

  if (ui && !hasField(body, "Screenshot")) {
    errors.push("UI evidence requires a Screenshot field");
  }

  return { valid: errors.length === 0, errors };
}

export function formatEvidenceReport(id, result) {
  if (result.valid) return `${id}: evidence complete`;
  return [`${id}: evidence incomplete`, ...result.errors.map((error) => `  - ${error}`)].join("\n");
}
