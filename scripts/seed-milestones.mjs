#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export const MILESTONES = [
  {
    title: "M0 — Execution substrate",
    description: "Issue system, contracts, test harness, orchestration, pilot.",
  },
  {
    title: "M1 — Contracts",
    description: "Encoding, settings, command registry, UI primitives. Release v0.2.",
  },
  {
    title: "M2 — Documents and tabs",
    description: "Document collection, per-tab state, tabs, drafts, session. Release v0.3.",
  },
  {
    title: "M3 — Navigation",
    description: "Palette, quick open, find/replace, outline, help. Release v0.3.",
  },
  {
    title: "M4 — Workspace",
    description: "Recursive tree, file operations, watcher, search, recent. Release v0.4.",
  },
  {
    title: "M5 — Editor",
    description: "Modes, focus, formatting, smart lists, live styling. Release v0.5.",
  },
  {
    title: "M6 — Markdown",
    description:
      "Parser migration, frontmatter, footnotes, callouts, math, Mermaid, images. Release v0.5.",
  },
  {
    title: "M7 — Preview",
    description: "Scroll sync, interactive tasks, read mode. Release v0.5.",
  },
  {
    title: "M8 — Settings and export",
    description: "Settings UI, typography, responsive, export/print. Release v0.5.",
  },
  {
    title: "M9 — OS and release",
    description: "Menus, window state, associations, updater, docs, audit. Release v1.0.",
  },
];

export function repo({ exec = execFileSync } = {}) {
  const raw = exec("gh", ["repo", "view", "--json", "nameWithOwner"], {
    encoding: "utf8",
  });
  const { nameWithOwner } = JSON.parse(raw);
  const [owner, name] = nameWithOwner.split("/");
  return { owner, name };
}

export function listMilestones({ owner, name }, { exec = execFileSync } = {}) {
  const raw = exec(
    "gh",
    ["api", "--paginate", "--slurp", `repos/${owner}/${name}/milestones?state=all&per_page=100`],
    { encoding: "utf8" },
  );
  return JSON.parse(raw).flat();
}

export function createMilestone({ owner, name }, milestone, { exec = execFileSync } = {}) {
  return exec(
    "gh",
    [
      "api",
      "--method",
      "POST",
      `repos/${owner}/${name}/milestones`,
      "-f",
      `title=${milestone.title}`,
      "-f",
      `description=${milestone.description}`,
    ],
    { encoding: "utf8" },
  );
}

export function seedMilestones({ exec = execFileSync, dryRun = false, log = console.log } = {}) {
  const target = repo({ exec });
  const existing = dryRun
    ? new Set()
    : new Set(listMilestones(target, { exec }).map((milestone) => milestone.title));
  let created = 0;

  for (const milestone of MILESTONES) {
    if (existing.has(milestone.title)) {
      log(`exists: ${milestone.title}`);
      continue;
    }
    if (dryRun) {
      log(`dry-run: create ${milestone.title}`);
      created += 1;
      continue;
    }
    createMilestone(target, milestone, { exec });
    created += 1;
    log(`created: ${milestone.title}`);
  }

  log(`Seeded ${created} milestone(s); ${existing.size} already existed.`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  seedMilestones({ dryRun: process.argv.includes("--dry-run") });
}
