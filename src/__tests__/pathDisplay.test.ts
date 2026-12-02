import { describe, expect, it } from "vitest";
import { formatDisplayPath } from "../lib/pathDisplay";

describe("formatDisplayPath", () => {
  it("shows a placeholder when no file is open", () => {
    expect(formatDisplayPath(null, null)).toBe("No file open");
  });

  it("shows an absolute path without a workspace", () => {
    expect(formatDisplayPath("/home/user/notes.md", null)).toBe("/home/user/notes.md");
  });

  it("shows a workspace-relative path with a leading dot", () => {
    expect(formatDisplayPath("/home/user/ws/notes.md", "/home/user/ws")).toBe("./notes.md");
  });

  it("shows the absolute path when the file is outside the workspace", () => {
    expect(formatDisplayPath("/home/user/other.md", "/home/user/ws")).toBe("/home/user/other.md");
  });
});
