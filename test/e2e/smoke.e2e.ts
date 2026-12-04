import { browser, expect } from "@wdio/globals";

const APP_URL = "http://localhost:1420";
const FIXTURE_PATH = "/tmp/md-editor-fixture/welcome.md";

const SECURITY_CONTENT = [
  "# Sanitizer fixture",
  "",
  "Hello from the fixture.",
  "",
  "<script>window.__xss = true;</script>",
  "",
  `<a href="javascript:alert('xss')" onclick="window.__xss = true">bad link</a>`,
  "",
  '<img src="missing.png" onerror="window.__xss = true" alt="bad image" />',
  "",
  '<p class="fixed inset-0 z-50 bg-white">overlay attempt</p>',
  "",
  '<span class="hljs-keyword language-js fixed inset-0">highlighted token</span>',
  "",
  "```js",
  'const message = "hello";',
  "```",
  "",
].join("\n");

async function openMockedFile(content: string) {
  const dialog = await browser.tauri.mock("plugin:dialog|open");
  await dialog.mockResolvedValue(FIXTURE_PATH);

  const openFile = await browser.tauri.mock("open_file");
  await openFile.mockResolvedValue({
    path: FIXTURE_PATH,
    content,
    is_modified: false,
  });

  await $("button=Open file").click();

  const preview = await $('[data-testid="markdown-preview"]');
  await preview.waitForDisplayed();
  return preview;
}

describe("MD Editor browser smoke", () => {
  beforeEach(async () => {
    await browser.url(APP_URL);
    await $('[data-testid="titlebar"]').waitForDisplayed();
    await browser.tauri.restoreAllMocks();
  });

  it("opens a file and renders sanitized markdown in the preview", async () => {
    const preview = await openMockedFile(SECURITY_CONTENT);

    await expect(preview).toHaveText(expect.stringContaining("Hello from the fixture."));
    await expect(preview).toHaveText(expect.stringContaining("overlay attempt"));

    const inspection = await browser.execute(() => {
      const root = document.querySelector('[data-testid="markdown-preview"]');
      if (!root) return null;

      const classes = new Set<string>();
      for (const element of root.querySelectorAll("[class]")) {
        for (const token of element.classList) {
          classes.add(token);
        }
      }

      return {
        scriptCount: root.querySelectorAll("script").length,
        eventAttributes: Array.from(root.querySelectorAll("*")).flatMap((element) =>
          Array.from(element.attributes)
            .map((attribute) => attribute.name)
            .filter((name) => name.toLowerCase().startsWith("on")),
        ),
        classes: Array.from(classes),
        badLinkHref: root.querySelector("a")?.getAttribute("href") ?? null,
        xss: window.__xss,
      };
    });

    expect(inspection).not.toBeNull();
    expect(inspection?.scriptCount).toBe(0);
    expect(inspection?.eventAttributes).toEqual([]);
    expect(inspection?.classes).not.toContain("fixed");
    expect(inspection?.classes).not.toContain("inset-0");
    expect(inspection?.classes).not.toContain("z-50");
    expect(inspection?.classes).not.toContain("bg-white");
    expect(inspection?.classes).toContain("hljs-keyword");
    expect(inspection?.classes).toContain("language-js");
    expect(inspection?.classes).toContain("hljs");
    expect(inspection?.badLinkHref ?? "").not.toContain("javascript:");
    expect(inspection?.xss).toBeUndefined();
  });

  it("autosaves modified content after the debounce", async () => {
    await openMockedFile("# Autosave\n\nInitial content.");
    await expect($('[data-testid="markdown-preview"]')).toHaveText(
      expect.stringContaining("Initial content."),
    );

    const saveFile = await browser.tauri.mock("save_file");
    await saveFile.mockResolvedValue(undefined);

    await browser.execute(() => {
      window.__MD_EDITOR__?.getState().updateContent("# Autosave\n\nChanged content.");
    });
    await expect($('[data-testid="save-status"]')).toHaveText("Unsaved");

    await browser.waitUntil(
      async () => {
        await saveFile.update();
        return saveFile.mock.calls.length > 0;
      },
      { timeout: 5_000, timeoutMsg: "autosave did not call save_file" },
    );

    expect(saveFile.mock.calls[0][0]).toEqual({
      path: FIXTURE_PATH,
      content: "# Autosave\n\nChanged content.",
    });
    await expect($('[data-testid="save-status"]')).toHaveText("Saved");
  });
});
