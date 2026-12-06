#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  extractAtids,
  findMissingAtids,
  findOrphanAtids,
  formatCoverageReport,
} from "./lib/atid.mjs";

const SOURCE_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".md"]);

function parseArgs(argv) {
  const options = {
    issues: null,
    issuesJson: null,
    github: false,
    testDirs: [],
    help: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--issues") options.issues = argv[++index];
    else if (arg === "--issues-json") options.issuesJson = argv[++index];
    else if (arg === "--github") options.github = true;
    else if (arg === "--tests") options.testDirs.push(argv[++index]);
    else if (arg === "--help" || arg === "-h") options.help = true;
  }
  if (options.testDirs.length === 0) {
    options.testDirs = ["src/__tests__", "test/e2e", "src-tauri/src"];
  }
  return options;
}

function walk(path, files = []) {
  const stat = statSync(path, { throwIfNoEntry: false });
  if (!stat) return files;
  if (stat.isDirectory()) {
    for (const entry of readdirSync(path)) {
      walk(join(path, entry), files);
    }
    return files;
  }
  if (SOURCE_EXTENSIONS.has(path.slice(path.lastIndexOf(".")))) files.push(path);
  return files;
}

function readDirTexts(path) {
  return walk(path).map((file) => readFileSync(file, "utf8"));
}

function readGithubIssues() {
  const json = execFileSync(
    "gh",
    ["issue", "list", "--state", "open", "--limit", "1000", "--json", "number,title,body"],
    { encoding: "utf8" },
  );
  return JSON.parse(json).map((issue) => `#${issue.number} ${issue.title}\n${issue.body ?? ""}`);
}

const options = parseArgs(process.argv.slice(2));

if (options.help) {
  console.log(`Usage: node scripts/check-at-coverage.mjs --github
       node scripts/check-at-coverage.mjs --issues <dir> [--tests <dir> ...]
       node scripts/check-at-coverage.mjs --issues-json <file> [--tests <dir> ...]

Fails when an ATID/SAT/EAT in an issue has no matching test reference.`);
  process.exit(0);
}

let issueTexts = [];
if (options.github) {
  try {
    issueTexts = readGithubIssues();
  } catch (error) {
    console.error("Could not read issues from GitHub with `gh`.");
    if (error.stderr) console.error(String(error.stderr).trim());
    process.exit(2);
  }
} else if (options.issuesJson) {
  issueTexts = JSON.parse(readFileSync(options.issuesJson, "utf8")).map(
    (issue) => `#${issue.number ?? ""} ${issue.title ?? ""}\n${issue.body ?? ""}`,
  );
} else if (options.issues) {
  issueTexts = readDirTexts(options.issues);
} else {
  console.error("Pass --github, --issues <dir>, or --issues-json <file>.");
  process.exit(2);
}

const testTexts = options.testDirs.flatMap((dir) => readDirTexts(dir));
const expected = new Set(issueTexts.flatMap((text) => extractAtids(text)));
const covered = new Set(testTexts.flatMap((text) => extractAtids(text)));
const missing = findMissingAtids(issueTexts, testTexts);
const orphans = findOrphanAtids(issueTexts, testTexts);

console.log(
  formatCoverageReport({ expected: expected.size, covered: covered.size, missing, orphans }),
);

if (orphans.length > 0) {
  console.log("Orphaned IDs are warnings: a shipped test may outlive its issue.");
}

process.exit(missing.length > 0 ? 1 : 0);
