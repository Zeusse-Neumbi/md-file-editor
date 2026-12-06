/**
 * Pure helpers for the PR size gate. Kept free of git/CLI concerns so the
 * behavior can be tested without a repository.
 */

export const DEFAULT_LIMIT = 400;

export const DEFAULT_EXCLUDED_PATTERNS = [
  "package-lock.json",
  "src-tauri/Cargo.lock",
  "docs/design/screenshots/",
  "test/e2e/screenshots/",
  "dist/",
];

function normalizePath(path) {
  return path.replace(/\\/g, "/").replace(/^\.\//, "");
}

export function isExcluded(path, patterns = DEFAULT_EXCLUDED_PATTERNS) {
  const normalized = normalizePath(path);
  return patterns.some((pattern) => {
    const normalizedPattern = normalizePath(pattern);
    return normalized === normalizedPattern || normalized.startsWith(normalizedPattern);
  });
}

export function parseNumstat(output) {
  return output
    .split("\n")
    .map((line) => line.trimEnd())
    .filter(Boolean)
    .map((line) => {
      const [addedRaw, deletedRaw, ...pathParts] = line.split("\t");
      const path = normalizePath(pathParts.join("\t"));
      const binary = addedRaw === "-" || deletedRaw === "-";
      return {
        path,
        added: binary ? 0 : Number.parseInt(addedRaw, 10) || 0,
        deleted: binary ? 0 : Number.parseInt(deletedRaw, 10) || 0,
        binary,
      };
    });
}

export function computeSize(
  changes,
  { limit = DEFAULT_LIMIT, excludedPatterns = DEFAULT_EXCLUDED_PATTERNS } = {},
) {
  const files = [];
  const excluded = [];
  const binary = [];

  for (const change of changes) {
    if (change.binary) {
      binary.push(change.path);
      continue;
    }
    if (isExcluded(change.path, excludedPatterns)) {
      excluded.push(change.path);
      continue;
    }
    files.push(change);
  }

  const added = files.reduce((sum, file) => sum + file.added, 0);
  const deleted = files.reduce((sum, file) => sum + file.deleted, 0);
  const total = added + deleted;

  return {
    limit,
    added,
    deleted,
    total,
    overLimit: total > limit,
    files: files.sort((a, b) => b.added + b.deleted - (a.added + a.deleted)),
    excluded: excluded.sort(),
    binary: binary.sort(),
  };
}

export function formatSizeReport(result) {
  const lines = [
    `PR size: ${result.total} changed lines (limit ${result.limit})`,
    `  added: ${result.added}`,
    `  deleted: ${result.deleted}`,
    `  files counted: ${result.files.length}`,
  ];

  if (result.files.length > 0) {
    lines.push("  top files:");
    for (const file of result.files.slice(0, 10)) {
      lines.push(`    ${file.added + file.deleted}\t${file.path}`);
    }
  }

  if (result.excluded.length > 0) {
    lines.push(`  excluded: ${result.excluded.length} (lockfiles/screenshots/build)`);
  }

  if (result.binary.length > 0) {
    lines.push(`  binary: ${result.binary.length}`);
  }

  if (result.overLimit) {
    lines.push(
      `FAIL: over the ${result.limit}-line cap by ${result.total - result.limit}. Split the change.`,
    );
  } else {
    lines.push(`OK: within the ${result.limit}-line cap.`);
  }

  return lines.join("\n");
}
