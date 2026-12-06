/**
 * Pure readiness checks for leaf/story/epic issue bodies.
 *
 * The linter is deliberately strict: a leaf that cannot answer these fields is
 * not ready for a fresh-context worker.
 */

export const REQUIRED_SECTIONS = [
  "Goal",
  "Parent and dependencies",
  "Contract slice",
  "Files allowed",
  "Acceptance criteria",
  "ATIDs and test map",
  "Evidence",
  "Tier and review",
  "Size guard",
  "Out of scope",
];

const ATID_PATTERN = /\b(?:AT|SAT|EAT)-(?=[A-Za-z0-9.-]*\d)[A-Za-z0-9][A-Za-z0-9.-]*\b/;
const ESTIMATE_PATTERN = /Estimated changed lines:\s*(\d+)/i;
const PLACEHOLDER_PATTERN = /\b(TODO|TBD|FIXME)\b/i;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasHeading(text, heading) {
  return new RegExp(`^##\\s+${escapeRegex(heading)}\\s*$`, "im").test(text);
}

export function validateIssueBody(body) {
  const errors = [];
  const warnings = [];
  const text = body ?? "";
  // GitHub issue forms emit `### Section`; hand-written issues use `## Section`.
  const normalized = text.replace(/^### /gm, "## ");

  for (const section of REQUIRED_SECTIONS) {
    if (!hasHeading(normalized, section)) {
      errors.push(`missing section: ## ${section}`);
    }
  }

  if (!ATID_PATTERN.test(text)) {
    errors.push("missing ATID/SAT/EAT identifier");
  }

  const estimate = ESTIMATE_PATTERN.exec(text);
  if (!estimate) {
    errors.push("missing 'Estimated changed lines: N' in Size guard");
  } else {
    const lines = Number.parseInt(estimate[1], 10);
    if (Number.isNaN(lines) || lines <= 0) {
      errors.push("estimated changed lines must be a positive number");
    } else if (lines > 400) {
      errors.push(`estimated changed lines ${lines} exceeds the 400-line cap`);
    } else if (lines > 350) {
      warnings.push(
        `estimated changed lines ${lines} is above the 350 planning target; record a size note`,
      );
    }
  }

  if (!/(^|\n)\s*-\s*\[[ xX]\]/m.test(text)) {
    errors.push("acceptance criteria must contain at least one checklist item");
  }

  if (PLACEHOLDER_PATTERN.test(text)) {
    errors.push("body contains a TODO/TBD/FIXME placeholder");
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function formatReadinessReport(id, result) {
  if (result.valid) {
    if (result.warnings?.length) {
      return [`${id}: ready with warnings`, ...result.warnings.map((w) => `  - ${w}`)].join("\n");
    }
    return `${id}: ready`;
  }
  return [`${id}: not ready`, ...result.errors.map((error) => `  - ${error}`)].join("\n");
}
