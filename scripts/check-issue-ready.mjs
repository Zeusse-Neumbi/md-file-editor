#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { formatReadinessReport, validateIssueBody } from "./lib/issue-readiness.mjs";

function parseArgs(argv) {
  const options = { file: null, issue: null, stdin: false, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--file") options.file = argv[++index];
    else if (arg === "--issue") options.issue = argv[++index];
    else if (arg === "--stdin") options.stdin = true;
    else if (arg === "--help" || arg === "-h") options.help = true;
  }
  return options;
}

const options = parseArgs(process.argv.slice(2));

if (options.help) {
  console.log(`Usage: node scripts/check-issue-ready.mjs --file <path>
       node scripts/check-issue-ready.mjs --issue <number>
       node scripts/check-issue-ready.mjs --stdin

Validates the leaf/story/epic issue contract before a worker claims it.`);
  process.exit(0);
}

let id = "issue";
let body;
try {
  if (options.issue) {
    const json = execFileSync(
      "gh",
      ["issue", "view", options.issue, "--json", "number,title,body"],
      { encoding: "utf8" },
    );
    const issue = JSON.parse(json);
    id = `#${issue.number} ${issue.title}`;
    body = issue.body ?? "";
  } else if (options.file) {
    id = options.file;
    body = readFileSync(options.file, "utf8");
  } else if (options.stdin) {
    body = readFileSync(0, "utf8");
  } else {
    console.error("Pass --file, --issue, or --stdin.");
    process.exit(2);
  }
} catch (error) {
  console.error("Could not read the issue body.");
  if (error.stderr) console.error(String(error.stderr).trim());
  process.exit(2);
}

const result = validateIssueBody(body);
console.log(formatReadinessReport(id, result));
process.exit(result.valid ? 0 : 1);
