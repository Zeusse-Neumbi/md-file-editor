#!/usr/bin/env node
import { execFileSync } from "node:child_process";

export const LABELS = [
  { name: "type:epic", color: "6f42c1", description: "Workstream epic" },
  { name: "type:story", color: "1d76db", description: "Story inside an epic" },
  { name: "type:task", color: "0e8a16", description: "Leaf task; exactly one PR" },
  { name: "wave:0", color: "8b949e", description: "M0 execution substrate" },
  { name: "wave:1", color: "8b949e", description: "M1 contracts" },
  { name: "wave:2", color: "8b949e", description: "M2 documents and tabs" },
  { name: "wave:3", color: "8b949e", description: "M3 navigation" },
  { name: "wave:4", color: "8b949e", description: "M4 workspace" },
  { name: "wave:5", color: "8b949e", description: "M5 editor" },
  { name: "wave:6", color: "8b949e", description: "M6 markdown" },
  { name: "wave:7", color: "8b949e", description: "M7 preview" },
  { name: "wave:8", color: "8b949e", description: "M8 settings and export" },
  { name: "wave:9", color: "8b949e", description: "M9 OS and release" },
  { name: "area:documents", color: "fbca04", description: "Document model and tabs" },
  { name: "area:workspace", color: "fbca04", description: "Workspace tree and operations" },
  { name: "area:markdown", color: "fbca04", description: "Markdown pipeline" },
  { name: "area:editor", color: "fbca04", description: "Editor behavior" },
  { name: "area:ui", color: "fbca04", description: "Components and design" },
  { name: "area:ipc", color: "fbca04", description: "Rust IPC and contracts" },
  { name: "area:release", color: "fbca04", description: "Release and platform" },
  { name: "tier:T0", color: "c2e0c6", description: "Free/fast mechanical leaf" },
  { name: "tier:T1", color: "c2e0c6", description: "Standard leaf" },
  { name: "tier:T2", color: "bfdadc", description: "Complex leaf" },
  { name: "tier:T3", color: "d4c5f9", description: "Critical leaf or review" },
  { name: "tier:T4", color: "f9d0c4", description: "Best-reasoning architect or security review" },
  { name: "size:s", color: "e4e669", description: "<=150 changed lines" },
  { name: "size:m", color: "e4e669", description: "150-300 changed lines" },
  { name: "size:l", color: "e4e669", description: "300-400 changed lines" },
  { name: "risk:low", color: "d93f0b", description: "Low risk" },
  { name: "risk:medium", color: "d93f0b", description: "Medium risk" },
  { name: "risk:high", color: "d93f0b", description: "High risk" },
  { name: "security-review", color: "b60205", description: "Requires T4 security review" },
  { name: "contract-change", color: "b60205", description: "Changes a frozen contract" },
  { name: "design-change", color: "5319e7", description: "Requires approved design issue" },
  { name: "spec-change", color: "5319e7", description: "Changes PRODUCT.md behavior" },
  { name: "needs-human", color: "f9d0c4", description: "Human checklist item" },
  { name: "blocked", color: "000000", description: "Cannot proceed yet" },
  { name: "ready", color: "0e8a16", description: "Passed readiness; blockers closed" },
];

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const label of LABELS) {
    execFileSync(
      "gh",
      [
        "label",
        "create",
        label.name,
        "--color",
        label.color,
        "--description",
        label.description,
        "--force",
      ],
      { stdio: "inherit" },
    );
  }
  console.log(`Seeded ${LABELS.length} labels.`);
}
