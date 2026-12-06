import { describe, expect, it } from "vitest";
import agents from "../../AGENTS.md?raw";
import execution from "../../docs/EXECUTION.md?raw";
import readme from "../../docs/README.md?raw";

const REQUIRED = [
  "## 2. Issue hierarchy",
  "## 4. Issue body contract",
  "## 5. Acceptance Test IDs",
  "## 6. Gates",
  "## 7. Model routing",
  "## 8. Parallelism and locks",
  "## 9. Evidence ledger",
  "## 10. Failure policy",
  "## 11. Human checklist",
  "## 12. Commands",
  "## 13. Definition of done",
  "## Invariants",
  "hard cap 400",
  "351–400 needs a recorded size note",
  "ROADMAP wins",
  "T4 is review/authority only",
  "Claim atomically",
  "60 minutes",
  "in-progress",
  "Leaf worker, rescue",
  "src/features/{documents,workspace,search,markdown,settings,command}/**",
  'describe("SAT-',
  'describe("EAT-',
  "G5/G6 fail",
  "npm run dev:agent",
  "debug build only",
  "AGENTS.md plus the relevant",
  "filesystem access stays in Rust",
  "Markdown is sanitized",
  "semantic tokens only",
  "encoding and line endings round-trip",
  "keyboard defaults hold",
  "plan ≤350",
  "never merge above 400",
  "Rust commands",
  "IPC and contracts",
  "Config and capabilities",
  "src/lib/ipc.ts",
  "src/lib/markdown.ts",
  "All M0 bootstrap leaves are exempt",
  "Design is frozen",
  "contract-change",
  "check:atids -- --github",
];

describe("execution program", () => {
  it("AT-00.1.1-1: documents an executable, internally consistent protocol", () => {
    const normalized = execution.replace(/\s+/g, " ");
    for (const phrase of REQUIRED) {
      expect(normalized, phrase).toContain(phrase.replace(/\s+/g, " "));
    }
    expect(execution).not.toContain("TODO");
    expect(execution).not.toContain("TBD");
    expect(readme).toContain("EXECUTION.md");
  });

  it("AT-00.1.9-1: the agent entry point and protocol carry the coding-file limit", () => {
    expect(agents).toContain("docs/EXECUTION.md");
    expect(agents.replace(/\s+/g, " ")).toContain(
      "`npm run check:file-size` runs in `npm run check:js`",
    );
    expect(execution.replace(/\s+/g, " ")).toContain(
      "npm run check:file-size # 500-line coding-file guard",
    );
    for (const phrase of ["500 lines", "check:file-size"]) {
      expect(agents).toContain(phrase);
      expect(execution).toContain(phrase);
    }
  });
});
