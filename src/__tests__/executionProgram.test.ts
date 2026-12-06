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
  "tier:T4",
  "T4 is review/authority only",
  "Claim atomically",
  "60 minutes",
  "in-progress",
  "Leaf worker, rescue",
  "src/features/{documents,workspace,search,markdown,settings}/**",
  'describe("SAT-',
  'describe("EAT-',
  "G5/G6 fail",
  "npm run dev:agent",
  "M0 leaves that create a missing command are exempt",
  "AGENTS.md plus the relevant",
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
    expect(agents).toContain("docs/EXECUTION.md");
  });
});
