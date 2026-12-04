import { undo } from "@codemirror/commands";
import { EditorView } from "@codemirror/view";
import { render, waitFor } from "@testing-library/react";
import { act } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { Editor } from "../components/Editor";
import { useEditorStore } from "../stores/useEditorStore";

function getView(container: HTMLElement): EditorView {
  const editorDom = container.querySelector(".cm-editor");
  if (!(editorDom instanceof HTMLElement)) {
    throw new Error("CodeMirror editor was not mounted");
  }

  const view = EditorView.findFromDOM(editorDom);
  if (!view) {
    throw new Error("CodeMirror view was not found");
  }
  return view;
}

describe("Editor", () => {
  beforeEach(() => {
    useEditorStore.setState({
      currentFilePath: "/workspace/a.md",
      currentContent: "# File A",
      savedContent: "# File A",
      isModified: false,
      saveStatus: "saved",
      lastKnownMtime: null,
      externalChangeDetected: false,
      toastMessage: null,
    });
  });

  it("renders without crashing", () => {
    const { container } = render(<Editor />);
    // CodeMirror creates a .cm-editor element
    expect(container.querySelector(".cm-editor")).toBeTruthy();
  });

  it("clears undo history when the open file changes", async () => {
    const { container } = render(<Editor />);
    const view = getView(container);

    act(() => {
      view.dispatch({
        changes: {
          from: 0,
          to: view.state.doc.length,
          insert: "# File A edited",
        },
      });
    });
    expect(useEditorStore.getState().currentContent).toBe("# File A edited");

    view.scrollDOM.scrollTop = 120;

    act(() => {
      useEditorStore.setState({
        currentFilePath: "/workspace/b.md",
        currentContent: "# File B",
        savedContent: "# File B",
        isModified: false,
        saveStatus: "saved",
      });
    });

    await waitFor(() => {
      expect(view.state.doc.toString()).toBe("# File B");
    });

    let undone = true;
    act(() => {
      undone = undo(view);
    });

    // Undo must not restore file A's document into file B.
    expect(undone).toBe(false);
    expect(view.state.doc.toString()).toBe("# File B");
    expect(view.state.selection.main.anchor).toBe(0);
    expect(view.scrollDOM.scrollTop).toBe(0);
  });
});
