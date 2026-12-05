import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import type { Extension } from "@codemirror/state";
import { EditorState } from "@codemirror/state";
import { EditorView, highlightActiveLine, keymap, placeholder } from "@codemirror/view";
import { useCallback, useEffect, useRef } from "react";
import { editorTheme } from "../lib/editorTheme";
import { useEditorStore } from "../stores/useEditorStore";

export function Editor() {
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const extensionsRef = useRef<Extension[] | null>(null);
  const lastFilePathRef = useRef<string | null>(useEditorStore.getState().currentFilePath);
  const currentFilePath = useEditorStore((s) => s.currentFilePath);
  const currentContent = useEditorStore((s) => s.currentContent);
  const updateContent = useEditorStore((s) => s.updateContent);
  const saveFile = useEditorStore((s) => s.saveFile);

  const handleSave = useCallback(() => {
    void saveFile();
  }, [saveFile]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: CodeMirror is initialized once; external content is handled by the effect below.
  useEffect(() => {
    if (!editorRef.current) return;

    const updateListener = EditorView.updateListener.of((update) => {
      if (update.docChanged) {
        const content = update.state.doc.toString();
        updateContent(content);
      }
    });

    const saveKeymap = keymap.of([
      {
        key: "Mod-s",
        run: () => {
          handleSave();
          return true;
        },
      },
      ...defaultKeymap,
      ...historyKeymap,
    ]);

    const extensions: Extension[] = [
      markdown({ base: markdownLanguage }),
      editorTheme(),
      history(),
      highlightActiveLine(),
      saveKeymap,
      updateListener,
      placeholder("Start writing. Markdown works here."),
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({
        "aria-label": "Markdown editor",
        spellcheck: "true",
      }),
    ];
    extensionsRef.current = extensions;

    const state = EditorState.create({
      doc: useEditorStore.getState().currentContent,
      selection: { anchor: 0 },
      extensions,
    });

    const view = new EditorView({
      state,
      parent: editorRef.current,
    });

    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, []);

  // Sync external content to CodeMirror. Rebuilding the state (instead of
  // dispatching a document replacement) clears undo history, so Ctrl+Z after a
  // file switch cannot restore the previous file. It also resets the cursor.
  useEffect(() => {
    const view = viewRef.current;
    if (!view || !extensionsRef.current) return;

    const pathChanged = lastFilePathRef.current !== currentFilePath;
    const docChanged = currentContent !== view.state.doc.toString();
    if (!pathChanged && !docChanged) return;

    lastFilePathRef.current = currentFilePath;

    view.setState(
      EditorState.create({
        doc: currentContent,
        selection: { anchor: 0 },
        extensions: extensionsRef.current,
      }),
    );

    if (pathChanged) {
      view.scrollDOM.scrollTop = 0;
    }
  }, [currentFilePath, currentContent]);

  return (
    <div className="flex-1 h-full overflow-hidden" data-testid="markdown-editor">
      <div ref={editorRef} className="h-full" />
    </div>
  );
}
