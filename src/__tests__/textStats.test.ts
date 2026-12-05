import { describe, expect, it } from "vitest";
import { countCharacters, countWords, readingMinutes } from "../lib/textStats";

describe("textStats", () => {
  it("counts words in latin text", () => {
    expect(countWords("Hello world, again.")).toBe(3);
    expect(countWords("   ")).toBe(0);
    expect(countWords("")).toBe(0);
  });

  it("counts CJK words with Intl.Segmenter when available", () => {
    expect(countWords("你好世界")).toBeGreaterThan(0);
  });

  it("counts Unicode code points", () => {
    expect(countCharacters("a😀b")).toBe(3);
  });

  it("rounds reading time up and never returns a fraction", () => {
    expect(readingMinutes(0)).toBe(0);
    expect(readingMinutes(1)).toBe(1);
    expect(readingMinutes(200)).toBe(1);
    expect(readingMinutes(201)).toBe(2);
  });
});
