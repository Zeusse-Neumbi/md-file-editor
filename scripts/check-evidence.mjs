#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { formatEvidenceReport, validateEvidence } from "./lib/evidence.mjs";

function parseArgs(argv) {
  const options = { file: null, pr: null, stdin: false, ui: false, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--file") options.file = argv[++index];
    else if (arg === "--pr") options.pr = argv[++index];
    else if (arg === "--stdin") options.stdin = true;
    else if (arg === "--ui") options.ui = true;
    else if (arg === "--help" || arg === "-h") options.help = true;
  }
  return options;
}

const options = parseArgs(process.argv.slice(2));

if (options.help) {
  console.log(`Usage: node scripts/check-evidence.mjs --file <path> [--ui]
       node scripts/check-evidence.mjs --pr <number> [--ui]
       node scripts/check-evidence.mjs --stdin [--ui]

Validates the structured evidence comment from docs/EXECUTION.md §9.`);
  process.exit(0);
}

let id = "evidence";
let body;
try {
  if (options.pr) {
    id = `PR #${options.pr}`;
    body = execFileSync("gh", ["pr", "view", options.pr, "--json", "body", "-q", ".body"], {
      encoding: "utf8",
    });
  } else if (options.file) {
    id = options.file;
    body = readFileSync(options.file, "utf8");
  } else if (options.stdin) {
    body = readFileSync(0, "utf8");
  } else {
    console.error("Pass --file, --pr, or --stdin.");
    process.exit(2);
  }
} catch (error) {
  console.error("Could not read the evidence body.");
  if (error.stderr) console.error(String(error.stderr).trim());
  process.exit(2);
}

const result = validateEvidence(body, { ui: options.ui });
console.log(formatEvidenceReport(id, result));
process.exit(result.valid ? 0 : 1);
