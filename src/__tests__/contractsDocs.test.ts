import { describe, expect, it } from "vitest";
import contracts from "../../docs/CONTRACTS.md?raw";
import readme from "../../docs/README.md?raw";

describe("contract documentation", () => {
  it("AT-00.3.7-1: documents every frozen contract section and is linked from the index", () => {
    for (const heading of [
      "## 1. Document model",
      "## 2. Session model",
      "## 3. Workspace model",
      "## 4. Settings",
      "## 5. Commands",
      "## 6. Search",
      "## 7. Events",
      "## 8. IPC commands",
      "## 9. Error and state copy",
      "## 10. Change process",
    ]) {
      expect(contracts).toContain(heading);
    }
    expect(readme).toContain("CONTRACTS.md");
    expect(contracts).toContain("contract-change");
  });
});
