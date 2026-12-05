import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { StatusBar } from "../components/StatusBar";
import { useEditorStore } from "../stores/useEditorStore";

describe("StatusBar", () => {
  beforeEach(() => {
    useEditorStore.setState({
      currentContent: "Hello world",
      saveStatus: "saved",
    });
  });

  it("shows save state, word count, and reading time", () => {
    render(<StatusBar />);

    expect(screen.getByTestId("save-status")).toHaveTextContent("Saved");
    expect(screen.getByTestId("save-status")).toHaveAttribute("title", "Saved");
    expect(screen.getByText("2 words")).toBeInTheDocument();
    expect(screen.getByText("11 characters")).toBeInTheDocument();
    expect(screen.getByText("1 min read")).toBeInTheDocument();
  });

  it("shows a save error with text, not color alone", () => {
    useEditorStore.setState({ saveStatus: "error" });
    render(<StatusBar />);

    expect(screen.getByTestId("save-status")).toHaveTextContent("Save error");
    expect(screen.getByTestId("save-status")).toHaveAttribute("title", "Save error");
  });

  it("shows zero minutes for an empty document", () => {
    useEditorStore.setState({ currentContent: "" });
    render(<StatusBar />);

    expect(screen.getByText("0 words")).toBeInTheDocument();
    expect(screen.getByText("0 min read")).toBeInTheDocument();
  });
});
