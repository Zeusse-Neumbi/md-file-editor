/**
 * Typed feature flags for story-level rollout.
 *
 * Flags default off, never call the network, and can be overridden in tests or
 * a development build. A story flips its flag only at its gate.
 */

export const FEATURE_FLAGS = {
  documentsTabs: "documents.tabs",
  documentsSession: "documents.session",
  documentsDrafts: "documents.drafts",
  workspaceTree: "workspace.tree",
  workspaceWatcher: "workspace.watcher",
  searchWorkspace: "search.workspace",
  markdownFrontmatter: "markdown.frontmatter",
  markdownFootnotes: "markdown.footnotes",
  markdownCallouts: "markdown.callouts",
  markdownMath: "markdown.math",
  markdownMermaid: "markdown.mermaid",
  previewScrollSync: "preview.scrollSync",
  previewLivePreview: "preview.livePreview",
  exportHtml: "export.html",
  exportPdf: "export.pdf",
} as const;

export type FeatureFlagId = (typeof FEATURE_FLAGS)[keyof typeof FEATURE_FLAGS];

const STORAGE_KEY = "md-editor.feature-flags";
const overrides = new Map<FeatureFlagId, boolean>();

function readStoredFlags(): Record<string, unknown> {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function isFeatureFlagId(value: string): value is FeatureFlagId {
  return Object.values(FEATURE_FLAGS).includes(value as FeatureFlagId);
}

export function isFeatureEnabled(id: FeatureFlagId): boolean {
  const override = overrides.get(id);
  if (override !== undefined) return override;

  const stored = readStoredFlags();
  return stored[id] === true;
}

export function setFeatureOverride(id: FeatureFlagId, enabled: boolean): void {
  overrides.set(id, enabled);
}

export function clearFeatureOverrides(): void {
  overrides.clear();
}

export function featureFlagDefaults(): Record<FeatureFlagId, boolean> {
  return Object.fromEntries(Object.values(FEATURE_FLAGS).map((id) => [id, false])) as Record<
    FeatureFlagId,
    boolean
  >;
}
