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
    expect(screen.queryByText("No markdown files found")).not.toBeInTheDocument();
  });

  it("recognizes .markdown and uppercase extensions from the backend flag", async () => {
    const user = userEvent.setup();
    const openFile = vi.fn().mockResolvedValue(undefined);
    resetStore({
      openFile,
      fileTree: [
        { name: "guide.markdown", path: "/ws/guide.markdown", is_dir: false, is_markdown: true },
        { name: "README.MD", path: "/ws/README.MD", is_dir: false, is_markdown: true },
      ],
    });
    render(<Sidebar />);

    await user.click(screen.getByText("guide.markdown"));
    await user.click(screen.getByText("README.MD"));

    expect(openFile).toHaveBeenNthCalledWith(1, "/ws/guide.markdown");
    expect(openFile).toHaveBeenNthCalledWith(2, "/ws/README.MD");
  });

  it("highlights the currently open file", () => {
    resetStore({ currentFilePath: "/ws/doc.md" });
    render(<Sidebar />);
    const docButton = screen.getByText("doc.md").closest("button");
    expect(docButton?.className).toContain("bg-accent-soft");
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

    const directoryButton = screen.getByText("subdir").closest("button");
    expect(directoryButton).toBeDisabled();
    await user.click(screen.getByText("subdir"));

    expect(openFile).not.toHaveBeenCalled();
  });

  it("never enables a directory even if the markdown flag is wrong", () => {
    resetStore({
      fileTree: [{ name: "weird", path: "/ws/weird", is_dir: true, is_markdown: true }],
    });
    render(<Sidebar />);

    expect(screen.getByText("weird").closest("button")).toBeDisabled();
    expect(screen.getByText("No markdown files found")).toBeInTheDocument();
  });

  it("filters visible files by name", async () => {
    const user = userEvent.setup();
    render(<Sidebar />);

    await user.type(screen.getByRole("searchbox", { name: "Filter files" }), "doc");

    expect(screen.getByText("doc.md")).toBeInTheDocument();
    expect(screen.queryByText("subdir")).not.toBeInTheDocument();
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

  it("shows the empty state but keeps directories visible when no markdown files exist", () => {
    resetStore({
      fileTree: [
        { name: "subdir", path: "/ws/subdir", is_dir: true, is_markdown: false },
        { name: "assets", path: "/ws/assets", is_dir: true, is_markdown: false },
      ],
    });
    render(<Sidebar />);

    expect(screen.getByText("No markdown files found")).toBeInTheDocument();
    expect(screen.getByText("subdir")).toBeInTheDocument();
    expect(screen.getByText("assets")).toBeInTheDocument();
  });
});
