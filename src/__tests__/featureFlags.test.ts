import { beforeEach, describe, expect, it } from "vitest";
import {
  clearFeatureOverrides,
  FEATURE_FLAGS,
  featureFlagDefaults,
  isFeatureEnabled,
  isFeatureFlagId,
  setFeatureOverride,
} from "../lib/featureFlags";

const STORAGE_KEY = "md-editor.feature-flags";

beforeEach(() => {
  clearFeatureOverrides();
  localStorage.clear();
});

describe("feature flags", () => {
  it("AT-00.5.7-1: unknown flags are off and known flags can be enabled", () => {
    expect(isFeatureEnabled(FEATURE_FLAGS.documentsTabs)).toBe(false);
    expect(isFeatureEnabled(FEATURE_FLAGS.markdownMath)).toBe(false);

    setFeatureOverride(FEATURE_FLAGS.documentsTabs, true);
    expect(isFeatureEnabled(FEATURE_FLAGS.documentsTabs)).toBe(true);
    expect(isFeatureEnabled(FEATURE_FLAGS.markdownMath)).toBe(false);

    clearFeatureOverrides();
    expect(isFeatureEnabled(FEATURE_FLAGS.documentsTabs)).toBe(false);
  });

  it("reads local overrides without a network call", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ [FEATURE_FLAGS.previewScrollSync]: true, bad: "yes" }),
    );
    expect(isFeatureEnabled(FEATURE_FLAGS.previewScrollSync)).toBe(true);
    expect(isFeatureEnabled(FEATURE_FLAGS.exportHtml)).toBe(false);
  });

  it("ships every flag off by default and validates ids", () => {
    const defaults = featureFlagDefaults();
    expect(Object.values(defaults).every((enabled) => enabled === false)).toBe(true);
    expect(isFeatureFlagId("documents.tabs")).toBe(true);
    expect(isFeatureFlagId("documents.tabs.extra")).toBe(false);
  });

  it("survives malformed storage", () => {
    localStorage.setItem(STORAGE_KEY, "{not-json");
    expect(isFeatureEnabled(FEATURE_FLAGS.documentsTabs)).toBe(false);
  });
});
