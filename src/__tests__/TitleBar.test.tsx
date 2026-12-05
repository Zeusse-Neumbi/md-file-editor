import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TitleBar } from "../components/TitleBar";
import { pickFile, pickFolder } from "../lib/filePicker";
import { useEditorStore } from "../stores/useEditorStore";

vi.mock("../lib/filePicker", () => ({
  pickFile: vi.fn(),
  pickFolder: vi.fn(),
}));

describe("TitleBar", () => {
  beforeEach(() => {
    useEditorStore.setState({
      currentFilePath: null,
      workspacePath: null,
      saveStatus: "saved",
    });
    vi.clearAllMocks();
  });

  it("shows the placeholder when no file is open", () => {
    render(<TitleBar />);
    expect(screen.getByText("No file open")).toBeInTheDocument();
  });

  it("shows a workspace-relative path", () => {
    useEditorStore.setState({
      currentFilePath: "/workspace/notes/today.md",
      workspacePath: "/workspace",
    });
    render(<TitleBar />);
    expect(screen.getByText("./notes/today.md")).toBeInTheDocument();
  });

  it("calls the file picker from the toolbar", async () => {
    const user = userEvent.setup();
    render(<TitleBar />);

    await user.click(screen.getByRole("button", { name: "Open file" }));
    await user.click(screen.getByRole("button", { name: "Open folder" }));

    expect(pickFile).toHaveBeenCalledTimes(1);
    expect(pickFolder).toHaveBeenCalledTimes(1);
  });

  it("toggles between paper and graphite", async () => {
    const user = userEvent.setup();
    window.localStorage.clear();
    document.documentElement.dataset.theme = "paper";
    render(<TitleBar />);

    const toggle = screen.getByTestId("theme-toggle");
    expect(toggle).toHaveAccessibleName("Switch to dark theme");
    await user.click(toggle);

    expect(document.documentElement.dataset.theme).toBe("graphite");
    expect(toggle).toHaveAccessibleName("Switch to light theme");
  });
});
