/** Pure helpers for the acceptance-test ID (ATID) traceability gate. */

function trimId(id) {
  return id.replace(/[.:-]+$/, "");
}

export function extractAtids(text) {
  if (!text) return [];
  const matches =
    text.match(/\b(?:AT|SAT|EAT)-(?=[A-Za-z0-9.-]*\d)[A-Za-z0-9][A-Za-z0-9.-]*\b/g) ?? [];
  return [...new Set(matches.map(trimId))].sort();
}

/** Comment-only references do not count as coverage; tests must name the ID. */
export function stripCommentLines(text) {
  return (text ?? "")
    .split("\n")
    .filter((line) => !/^\s*(\/\/|\/\*|\*|<!--)/.test(line))
    .join("\n");
}

export function summarizeCoverage(issueTexts, testTexts) {
  const expected = new Set(issueTexts.flatMap((text) => extractAtids(text)));
  const covered = new Set(testTexts.flatMap((text) => extractAtids(stripCommentLines(text))));
  const missing = [...expected].filter((id) => !covered.has(id)).sort();
  const orphans = [...covered].filter((id) => !expected.has(id)).sort();
  return {
    expected: expected.size,
    covered: expected.size - missing.length,
    missing,
    orphans,
  };
}

export function findMissingAtids(issueTexts, testTexts) {
  return summarizeCoverage(issueTexts, testTexts).missing;
}

export function findOrphanAtids(issueTexts, testTexts) {
  return summarizeCoverage(issueTexts, testTexts).orphans;
}

export function formatCoverageReport({ expected, covered, missing, orphans }) {
  const lines = [
    `ATID coverage: ${covered}/${expected} found`,
    `  missing: ${missing.length}`,
    `  orphaned (in tests, not in issues): ${orphans.length}`,
  ];

  if (missing.length > 0) {
    lines.push("  missing IDs:");
    for (const id of missing.slice(0, 20)) lines.push(`    ${id}`);
    if (missing.length > 20) lines.push(`    ... and ${missing.length - 20} more`);
  }

  if (orphans.length > 0) {
    lines.push("  orphaned IDs:");
    for (const id of orphans.slice(0, 20)) lines.push(`    ${id}`);
    if (orphans.length > 20) lines.push(`    ... and ${orphans.length - 20} more`);
  }

  return lines.join("\n");
}
