#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { computeSize, DEFAULT_LIMIT, formatSizeReport, parseNumstat } from "./lib/pr-size.mjs";

function parseArgs(argv) {
  const options = { base: null, limit: DEFAULT_LIMIT, json: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--base") options.base = argv[++index];
    else if (arg === "--limit") options.limit = Number.parseInt(argv[++index], 10);
    else if (arg === "--json") options.json = true;
    else if (arg === "--help" || arg === "-h") options.help = true;
  }
  return options;
}

function gitDiff(base) {
  return execFileSync("git", ["diff", "--numstat", `${base}...HEAD`], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

const options = parseArgs(process.argv.slice(2));

if (options.help) {
  console.log(`Usage: node scripts/check-pr-size.mjs [--base <sha>] [--limit 400] [--json]

Counts added + deleted lines in the current branch against the base.
Excludes lockfiles, screenshots, and build output.`);
  process.exit(0);
}

if (!Number.isFinite(options.limit) || options.limit <= 0) {
  console.error("Invalid --limit; expected a positive number.");
  process.exit(2);
}

const base = options.base || process.env.GITHUB_BASE_SHA || process.env.BASE_SHA || "origin/main";

let output;
try {
  output = gitDiff(base);
} catch (error) {
  console.error(`Could not diff against '${base}'.`);
  if (error.stderr) console.error(String(error.stderr).trim());
  console.error("Pass --base <sha> or set BASE_SHA.");
  process.exit(2);
}

const result = computeSize(parseNumstat(output), { limit: options.limit });

if (options.json) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log(formatSizeReport(result));
}

process.exit(result.overLimit ? 1 : 0);
