import { describe, expect, it } from "vitest";
import agents from "../../AGENTS.md?raw";
import execution from "../../docs/EXECUTION.md?raw";
import readme from "../../docs/README.md?raw";

function section(heading: string): string {
  const start = execution.indexOf(heading);
  if (start === -1) return "";
  const next = execution.indexOf("\n## ", start + heading.length);
  return execution.slice(start, next === -1 ? undefined : next);
}

describe("execution program", () => {
  it("AT-00.1.1-1: documents an executable, internally consistent protocol", () => {
    const required = [
      "## 2. Issue hierarchy",
      "## 4. Issue body contract",
      "## 5. Acceptance Test IDs",
      "## 6. Gates",
      "## 7. Model routing",
      "## 8. Parallelism and locks",
      "## 9. Evidence ledger",
      "## 10. Failure policy",
      "## 11. Human checklist",
      "## 13. Definition of done",
    ];
    for (const heading of required) {
      expect(section(heading).length, heading).toBeGreaterThan(80);
    }

    expect(execution).toContain("hard cap is 400");
    expect(execution).toContain("tier:T0");
    expect(execution).toContain("tier:T4");
    expect(execution).toContain("| M9 |");
    expect(execution).toContain("Claim atomically");
    expect(execution).toContain("npm run dev:agent");
    expect(execution).toContain("check:atids");
    expect(execution).toContain("G5");
    expect(execution).toContain("G6");
    expect(execution).not.toContain("TODO");
    expect(execution).not.toContain("TBD");

    expect(readme).toContain("EXECUTION.md");
    expect(agents).toContain("docs/EXECUTION.md");
  });
});
