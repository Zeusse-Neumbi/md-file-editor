import { describe, expect, it } from "vitest";
import { formatDisplayPath } from "../lib/pathDisplay";

describe("formatDisplayPath", () => {
  it("shows a placeholder when no file is open", () => {
    expect(formatDisplayPath(null, null)).toBe("No file open");
  });

  it("shows an absolute path without a workspace", () => {
    expect(formatDisplayPath("/home/user/notes.md", null)).toBe("/home/user/notes.md");
  });

  it("shows a workspace-relative path with a leading dot and slash", () => {
    expect(formatDisplayPath("/home/user/ws/notes.md", "/home/user/ws")).toBe("./notes.md");
  });

  it("handles a workspace path with a trailing separator", () => {
    expect(formatDisplayPath("/home/user/ws/notes.md", "/home/user/ws/")).toBe("./notes.md");
  });

  it("does not treat a sibling with a shared prefix as inside the workspace", () => {
    expect(formatDisplayPath("/home/user/ws2/notes.md", "/home/user/ws")).toBe(
      "/home/user/ws2/notes.md",
    );
  });

  it("shows the absolute path when the file is outside the workspace", () => {
    expect(formatDisplayPath("/home/user/other.md", "/home/user/ws")).toBe("/home/user/other.md");
  });

  it("handles Windows separators and sibling prefixes", () => {
    expect(formatDisplayPath("C:\\work\\ws\\notes.md", "C:\\work\\ws")).toBe("./notes.md");
    expect(formatDisplayPath("C:\\work\\ws2\\notes.md", "C:\\work\\ws")).toBe(
      "C:\\work\\ws2\\notes.md",
    );
  });

  it("handles a filesystem root workspace", () => {
    expect(formatDisplayPath("/notes.md", "/")).toBe("./notes.md");
  });
});
