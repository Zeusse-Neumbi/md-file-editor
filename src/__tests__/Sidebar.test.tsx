import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Sidebar } from "../components/Sidebar";
import { useEditorStore } from "../stores/useEditorStore";

const entries = [
  { name: "subdir", path: "/ws/subdir", is_dir: true, is_markdown: false },
  { name: "doc.md", path: "/ws/doc.md", is_dir: false, is_markdown: true },
  { name: "notes.txt", path: "/ws/notes.txt", is_dir: false, is_markdown: false },
];

function resetStore(overrides: Partial<ReturnType<typeof useEditorStore.getState>> = {}) {
  useEditorStore.setState({
    fileTree: entries,
    workspacePath: "/ws",
    isLoadingFileTree: false,
    currentFilePath: null,
    openFile: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  });
}

describe("Sidebar", () => {
  beforeEach(() => {
    resetStore();
  });

  it("renders nothing when no workspace is open", () => {
    resetStore({ workspacePath: null });
    const { container } = render(<Sidebar />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders directories and markdown files only", () => {
    render(<Sidebar />);
    expect(screen.getByText("subdir")).toBeInTheDocument();
    expect(screen.getByText("doc.md")).toBeInTheDocument();
    expect(screen.queryByText("notes.txt")).not.toBeInTheDocument();
  });

  it("highlights the currently open file", () => {
    resetStore({ currentFilePath: "/ws/doc.md" });
    render(<Sidebar />);
    const docButton = screen.getByText("doc.md").closest("button");
    expect(docButton?.className).toContain("bg-sidebar-hover");
  });

  it("calls openFile when clicking a markdown file", async () => {
    const user = userEvent.setup();
    const openFile = vi.fn().mockResolvedValue(undefined);
    resetStore({ openFile });
    render(<Sidebar />);

    await user.click(screen.getByText("doc.md"));

    expect(openFile).toHaveBeenCalledWith("/ws/doc.md");
  });

  it("does not call openFile when clicking a directory", async () => {
    const user = userEvent.setup();
    const openFile = vi.fn().mockResolvedValue(undefined);
    resetStore({ openFile });
    render(<Sidebar />);

    await user.click(screen.getByText("subdir"));

    expect(openFile).not.toHaveBeenCalled();
  });

  it("shows loading state", () => {
    resetStore({ isLoadingFileTree: true, fileTree: [] });
    render(<Sidebar />);
    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("shows empty state when no files", () => {
    resetStore({ fileTree: [] });
    render(<Sidebar />);
    expect(screen.getByText("No markdown files found")).toBeInTheDocument();
  });

  it("shows empty state when only non-markdown files exist", () => {
    resetStore({
      fileTree: [{ name: "notes.txt", path: "/ws/notes.txt", is_dir: false, is_markdown: false }],
    });
    render(<Sidebar />);
    expect(screen.getByText("No markdown files found")).toBeInTheDocument();
    expect(screen.queryByText("notes.txt")).not.toBeInTheDocument();
  });
});
