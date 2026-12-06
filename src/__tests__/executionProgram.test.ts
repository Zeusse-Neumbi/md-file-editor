import { describe, expect, it } from "vitest";
import execution from "../../docs/EXECUTION.md?raw";
import readme from "../../docs/README.md?raw";

describe("execution program", () => {
  it("AT-00.1.1-1: documents hierarchy, gates, routing, locks, evidence, and done", () => {
    for (const heading of [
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
    ]) {
      expect(execution).toContain(heading);
    }
    expect(readme).toContain("EXECUTION.md");
  });
});
