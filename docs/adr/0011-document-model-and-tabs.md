# ADR-0011: Document model with tabs and per-document editor state

- Status: Accepted
- Date: 2026-12-04
- Related: `src/stores/useEditorStore.ts`, `src/components/Editor.tsx`

## Context

The current store holds one `currentContent`, one `savedContent`, one mtime, and
one save status. Tabs, session restore, background saves, per-tab undo, and
external changes for non-active files cannot be represented safely.

## Decision

Move to a document collection:

- `documents: Record<DocumentId, Document>` with `path`, `title`, `content`,
  `savedContent`, `mtime`, `saveStatus`, `isModified`, `viewMode`, `cursor`,
  `scrollTop`, and `lastActiveAt`.
- `tabOrder: DocumentId[]` and `activeDocumentId`.
- One CodeMirror `EditorView`; one `EditorState` per document. Switch tabs with
  `view.setState(state)` so undo history is preserved.
- A save queue per document, not one global queue.
- A close-all flow that iterates dirty documents and saves or discards each.

## Consequences

- The store rewrite is a prerequisite for tabs, watcher, search, and session
  restore.
- Tests must cover: switching tabs with undo, concurrent saves, background
  external changes, close-all with one failure, and session restore of missing
  files.
- The editor must not rebuild state on every keystroke; only tab/file changes
  swap state.
- Memory grows with open tabs; cap at 20 and document the limit.
