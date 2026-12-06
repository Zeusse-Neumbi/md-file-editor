/**
 * Pure helpers for the 500-line coding-file limit.
 *
 * Existing over-limit files are ratcheted in `file-size-baseline.json`: they may
 * not grow, and must be split before the baseline entry is removed.
 */

export const DEFAULT_LIMIT = 500;

export const CODING_EXTENSIONS = [
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".rs",
  ".css",
  ".html",
];

export const DEFAULT_EXCLUDED = [
  "design/prototype/",
  "node_modules/",
  "dist/",
  "src-tauri/target/",
  "src-tauri/gen/",
];

function normalizePath(path) {
  return path.replace(/\\/g, "/").replace(/^\.\//, "");
}

export function countLines(content) {
  if (!content) return 0;
  const normalized = content.endsWith("\n") ? content.slice(0, -1) : content;
  return normalized === "" ? 0 : normalized.split("\n").length;
}

export function isCodingFile(
  path,
  { extensions = CODING_EXTENSIONS, excluded = DEFAULT_EXCLUDED } = {},
) {
  const normalized = normalizePath(path);
  if (excluded.some((prefix) => normalized.startsWith(normalizePath(prefix)))) return false;
  return extensions.some((extension) => normalized.endsWith(extension));
}

export function evaluateFile(path, lines, { limit = DEFAULT_LIMIT, baseline = {} } = {}) {
  if (!isCodingFile(path)) return { path, lines, status: "ignored" };
  if (lines <= limit) return { path, lines, status: "ok" };

  const allowed = baseline[normalizePath(path)];
  if (allowed === undefined) return { path, lines, status: "violation", limit };
  if (lines > allowed) {
    return { path, lines, status: "regressed", baseline: allowed, limit };
  }
  return { path, lines, status: "baselined", baseline: allowed, limit };
}

export function evaluateFiles(entries, options = {}) {
  const results = entries.map((entry) => evaluateFile(entry.path, entry.lines, options));
  return {
    violations: results.filter(
      (result) => result.status === "violation" || result.status === "regressed",
    ),
    baselined: results.filter((result) => result.status === "baselined"),
    ok: results.filter((result) => result.status === "ok"),
    results,
  };
}

export function formatFileSizeReport(summary, limit = DEFAULT_LIMIT) {
  const lines = [
    `Coding file limit: ${limit} lines`,
    `  ok: ${summary.ok.length}`,
    `  baselined: ${summary.baselined.length}`,
    `  violations: ${summary.violations.length}`,
  ];

  if (summary.baselined.length > 0) {
    lines.push("  baselined files (split before removing):");
    for (const file of summary.baselined) {
      lines.push(`    ${file.lines}/${file.baseline}\t${file.path}`);
    }
  }

  if (summary.violations.length > 0) {
    lines.push("  violations:");
    for (const file of summary.violations) {
      const detail =
        file.status === "regressed"
          ? `grew from ${file.baseline} to ${file.lines}`
          : `${file.lines} > ${limit}`;
      lines.push(`    ${detail}\t${file.path}`);
    }
    lines.push("FAIL: split the file or, for an existing baseline, reduce it.");
  } else {
    lines.push(`OK: no coding file exceeds ${limit} lines without a baseline.`);
  }

  return lines.join("\n");
}
