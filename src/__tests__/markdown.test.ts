import { describe, expect, it } from "vitest";
import { renderMarkdown } from "../lib/markdown";

describe("renderMarkdown", () => {
  it("renders basic markdown", () => {
    const result = renderMarkdown("# Hello");
    expect(result).toContain("<h1");
    expect(result).toContain("Hello");
  });

  it("renders GFM tables", () => {
    const md = "| A | B |\n|---|---|\n| 1 | 2 |";
    const result = renderMarkdown(md);
    expect(result).toContain("<table");
    expect(result).toContain("<th");
    expect(result).toContain("<td");
  });

  it("renders code blocks with syntax highlighting", () => {
    const md = "```js\nconst x = 1;\n```";
    const result = renderMarkdown(md);
    expect(result).toContain("<pre");
    expect(result).toContain('<code class="hljs language-js"');
    expect(result).toContain("hljs-keyword");
    expect(result).toContain("<span");
  });

  it("returns empty string for empty input", () => {
    expect(renderMarkdown("")).toBe("");
    expect(renderMarkdown(undefined as unknown as string)).toBe("");
  });

  it("renders plain text without tags", () => {
    const result = renderMarkdown("just text");
    expect(result).toContain("just text");
  });

  it("renders blockquotes", () => {
    const md = "> quote";
    const result = renderMarkdown(md);
    expect(result).toContain("<blockquote");
    expect(result).toContain("quote");
  });

  it("renders unordered lists", () => {
    const md = "- item 1\n- item 2";
    const result = renderMarkdown(md);
    expect(result).toContain("<ul");
    expect(result).toContain("<li");
    expect(result).toContain("item 1");
    expect(result).toContain("item 2");
  });

  it("renders ordered lists", () => {
    const md = "1. first\n2. second";
    const result = renderMarkdown(md);
    expect(result).toContain("<ol");
    expect(result).toContain("first");
    expect(result).toContain("second");
  });

  it("renders links", () => {
    const md = "[click](https://example.com)";
    const result = renderMarkdown(md);
    expect(result).toContain('<a href="https://example.com"');
    expect(result).toContain("click");
  });

  it("renders images", () => {
    const md = "![alt](img.png)";
    const result = renderMarkdown(md);
    expect(result).toContain('<img src="img.png"');
  });

  it("strips XSS from raw HTML in markdown", () => {
    const md = '<script>alert("xss")</script>';
    const result = renderMarkdown(md);
    expect(result).not.toContain("<script");
    expect(result).not.toContain("alert");
  });

  it("strips onclick attributes", () => {
    const md = '<a onclick="alert(1)">click</a>';
    const result = renderMarkdown(md);
    expect(result).not.toContain("onclick");
  });

  it("strips javascript: links", () => {
    const result = renderMarkdown("[click](javascript:alert(1))");
    expect(result).not.toContain("javascript:");
  });

  it("strips arbitrary utility classes from raw HTML", () => {
    const md = '<p class="fixed inset-0 z-50 bg-white">Cover</p>';
    const result = renderMarkdown(md);
    expect(result).toContain("Cover");
    expect(result).not.toContain("class=");
    expect(result).not.toContain("fixed");
    expect(result).not.toContain("inset-0");
  });

  it("keeps only highlight.js class tokens", () => {
    const md = '<code class="hljs-keyword fixed inset-0">const</code>';
    const result = renderMarkdown(md);
    expect(result).toContain('class="hljs-keyword"');
    expect(result).not.toContain("fixed");
    expect(result).not.toContain("inset-0");
  });

  it("keeps hljs and language class tokens together", () => {
    const md = '<code class="hljs language-js fixed">const x = 1;</code>';
    const result = renderMarkdown(md);
    expect(result).toContain('class="hljs language-js"');
    expect(result).not.toContain("fixed");
  });

  it("strips target attributes from links but keeps rel", () => {
    const md = '<a href="https://example.com" target="_blank" rel="noopener noreferrer">x</a>';
    const result = renderMarkdown(md);
    expect(result).not.toContain("target=");
    expect(result).toContain('rel="noopener noreferrer"');
  });

  it("renders horizontal rules", () => {
    const result = renderMarkdown("---");
    expect(result).toContain("<hr");
  });

  it("renders inline code", () => {
    const result = renderMarkdown("Use `code` here");
    expect(result).toContain("<code");
    expect(result).toContain("code");
  });

  it("renders task lists", () => {
    const md = "- [x] done\n- [ ] todo";
    const result = renderMarkdown(md);
    expect(result).toContain("checked");
    expect(result).toContain("done");
    expect(result).toContain("todo");
  });
});
