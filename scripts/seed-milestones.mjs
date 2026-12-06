#!/usr/bin/env node
import { execFileSync } from "node:child_process";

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

function repo() {
  const raw = execFileSync("gh", ["repo", "view", "--json", "nameWithOwner"], {
    encoding: "utf8",
  });
  const { nameWithOwner } = JSON.parse(raw);
  const [owner, name] = nameWithOwner.split("/");
  return { owner, name };
}

export function listMilestones({ owner, name }) {
  const raw = execFileSync(
    "gh",
    ["api", `repos/${owner}/${name}/milestones?state=all&per_page=100`],
    { encoding: "utf8" },
  );
  return JSON.parse(raw);
}

export function createMilestone({ owner, name }, milestone) {
  return execFileSync(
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

if (import.meta.url === `file://${process.argv[1]}`) {
  const target = repo();
  const existing = new Set(listMilestones(target).map((milestone) => milestone.title));
  let created = 0;
  for (const milestone of MILESTONES) {
    if (existing.has(milestone.title)) {
      console.log(`exists: ${milestone.title}`);
      continue;
    }
    createMilestone(target, milestone);
    created += 1;
    console.log(`created: ${milestone.title}`);
  }
  console.log(`Seeded ${created} milestone(s); ${existing.size} already existed.`);
}
