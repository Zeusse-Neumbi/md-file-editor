#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  countLines,
  DEFAULT_LIMIT,
  evaluateFiles,
  formatFileSizeReport,
  isCodingFile,
} from "./lib/file-size.mjs";

const BASELINE_PATH = "scripts/file-size-baseline.json";

function parseArgs(argv) {
  const options = { limit: DEFAULT_LIMIT, writeBaseline: false, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--limit") options.limit = Number.parseInt(argv[++index], 10);
    else if (arg === "--write-baseline") options.writeBaseline = true;
    else if (arg === "--help" || arg === "-h") options.help = true;
  }
  return options;
}

function listTrackedFiles() {
  const raw = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" });
  return raw.split("\0").filter(Boolean);
}

const options = parseArgs(process.argv.slice(2));

if (options.help) {
  console.log(`Usage: node scripts/check-file-size.mjs [--limit 500] [--write-baseline]

Fails when a tracked coding file exceeds the limit. Existing over-limit files are
ratcheted in ${BASELINE_PATH}: they may not grow and should be split.`);
  process.exit(0);
}

if (!Number.isFinite(options.limit) || options.limit <= 0) {
  console.error("Invalid --limit; expected a positive number.");
  process.exit(2);
}

const baseline = JSON.parse(readFileSync(join(process.cwd(), BASELINE_PATH), "utf8"));
const entries = listTrackedFiles()
  .filter((path) => isCodingFile(path))
  .map((path) => ({
    path,
    lines: countLines(readFileSync(join(process.cwd(), path), "utf8")),
  }));

if (options.writeBaseline) {
  const next = {};
  for (const entry of entries) {
    if (entry.lines > options.limit) next[entry.path] = entry.lines;
  }
  writeFileSync(join(process.cwd(), BASELINE_PATH), `${JSON.stringify(next, null, 2)}\n`, "utf8");
  console.log(`Wrote ${Object.keys(next).length} baseline entr(y/ies).`);
  process.exit(0);
}

const summary = evaluateFiles(entries, { limit: options.limit, baseline });
console.log(formatFileSizeReport(summary, options.limit));
process.exit(summary.violations.length > 0 ? 1 : 0);
