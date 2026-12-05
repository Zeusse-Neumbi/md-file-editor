import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import type { Extension } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { tags } from "@lezer/highlight";

const markdownHighlight = HighlightStyle.define([
  {
    tag: [tags.heading1, tags.heading2, tags.heading3, tags.heading4, tags.heading5, tags.heading6],
    color: "var(--text-primary)",
    fontFamily: "var(--app-font-prose)",
    fontWeight: "600",
  },
  { tag: tags.heading1, fontSize: "1.75em", lineHeight: "1.25" },
  { tag: tags.heading2, fontSize: "1.45em", lineHeight: "1.3" },
  { tag: tags.heading3, fontSize: "1.22em", lineHeight: "1.35" },
  { tag: tags.strong, fontWeight: "600" },
  { tag: tags.emphasis, fontStyle: "italic" },
  { tag: tags.strikethrough, textDecoration: "line-through", color: "var(--text-tertiary)" },
  { tag: tags.link, color: "var(--accent)", textDecoration: "underline" },
  { tag: tags.url, color: "var(--text-tertiary)" },
  {
    tag: tags.monospace,
    color: "var(--text-primary)",
    fontFamily: "var(--app-font-mono)",
    fontSize: "0.88em",
  },
  { tag: tags.quote, color: "var(--text-secondary)", fontStyle: "italic" },
  { tag: tags.list, color: "var(--text-secondary)" },
  { tag: [tags.meta, tags.processingInstruction], color: "var(--text-tertiary)" },
  { tag: tags.contentSeparator, color: "var(--text-tertiary)" },
  { tag: tags.keyword, color: "var(--accent)" },
  { tag: [tags.string, tags.special(tags.string)], color: "var(--success)" },
  {
    tag: [tags.comment, tags.lineComment, tags.blockComment],
    color: "var(--text-tertiary)",
    fontStyle: "italic",
  },
  { tag: [tags.number, tags.bool, tags.null], color: "var(--warning)" },
  { tag: [tags.typeName, tags.className, tags.namespace], color: "var(--accent)" },
  {
    tag: [tags.function(tags.variableName), tags.definition(tags.variableName)],
    color: "var(--text-primary)",
    fontWeight: "500",
  },
  { tag: [tags.variableName, tags.propertyName], color: "var(--text-primary)" },
  { tag: tags.operator, color: "var(--text-secondary)" },
  { tag: tags.punctuation, color: "var(--text-tertiary)" },
]);

export function editorTheme(): Extension {
  return [
    EditorView.theme({
      "&": {
        height: "100%",
        backgroundColor: "var(--canvas)",
        color: "var(--text-primary)",
      },
      ".cm-scroller": {
        fontFamily: "var(--app-font-prose)",
        lineHeight: "var(--editor-line-height)",
        overflow: "auto",
      },
      ".cm-content": {
        maxWidth: "calc(var(--editor-measure) + (var(--editor-pad-x) * 2))",
        width: "100%",
        margin: "0 auto",
        padding: "32px 0 40vh",
        fontFamily: "var(--app-font-prose)",
        fontSize: "var(--editor-font-size)",
        lineHeight: "var(--editor-line-height)",
      },
      ".cm-line": {
        padding: "0 var(--editor-pad-x)",
      },
      ".cm-gutters": {
        backgroundColor: "var(--canvas)",
        border: "none",
        color: "var(--text-tertiary)",
      },
      ".cm-activeLine": {
        backgroundColor: "var(--editor-active-line)",
      },
      ".cm-activeLineGutter": {
        backgroundColor: "transparent",
      },
      ".cm-selectionBackground, ::selection": {
        backgroundColor: "var(--selection) !important",
      },
      ".cm-cursor, .cm-dropCursor": {
        borderLeftColor: "var(--accent)",
        borderLeftWidth: "2px",
      },
      ".cm-placeholder": {
        color: "var(--text-tertiary)",
        fontStyle: "normal",
      },
      ".cm-panels": {
        backgroundColor: "var(--surface)",
        color: "var(--text-primary)",
        borderColor: "var(--border)",
      },
      ".cm-searchMatch": {
        backgroundColor: "var(--accent-soft)",
        outline: "1px solid var(--accent)",
      },
      ".cm-selectionMatch": {
        backgroundColor: "var(--accent-soft)",
      },
      ".cm-tooltip": {
        backgroundColor: "var(--surface-raised)",
        border: "1px solid var(--border-strong)",
        color: "var(--text-primary)",
      },
      ".cm-tooltip-autocomplete > ul > li[aria-selected]": {
        backgroundColor: "var(--accent-soft)",
        color: "var(--text-primary)",
      },
      ".cm-foldPlaceholder": {
        backgroundColor: "var(--surface-raised)",
        border: "1px solid var(--border)",
        color: "var(--text-tertiary)",
      },
      "&.cm-focused": {
        outline: "none",
      },
    }),
    syntaxHighlighting(markdownHighlight),
  ];
}
