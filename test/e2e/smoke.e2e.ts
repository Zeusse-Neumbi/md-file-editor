import { browser, expect } from "@wdio/globals";

declare global {
  interface Window {
    __MD_EDITOR__?: {
      getState: () => {
        currentFilePath: string | null;
        updateContent: (content: string) => void;
      };
    };
  }
}

const FIXTURE_PATH = "/tmp/md-editor-fixture/welcome.md";

async function openMockedFile(content: string) {
  await browser.url("http://localhost:1420");

  const dialog = await browser.tauri.mock("plugin:dialog|open");
  await dialog.mockResolvedValue(FIXTURE_PATH);

  const openFile = await browser.tauri.mock("open_file");
  await openFile.mockResolvedValue({
    path: FIXTURE_PATH,
    content,
    is_modified: false,
  });

  const openButton = await $("button=Open file");
  await openButton.waitForDisplayed();
  await openButton.click();
}

describe("MD Editor browser smoke", () => {
  it("opens a file and renders sanitized markdown in the preview", async () => {
    await openMockedFile(
      "# Fixture\n\nHello from the fixture.\n\n<script>window.__xss = true;</script>",
    );

    const preview = await $('[data-testid="markdown-preview"]');
    await preview.waitForDisplayed();
    await expect(preview).toHaveText(expect.stringContaining("Hello from the fixture."));
    await expect(preview).not.toHaveText(expect.stringContaining("<script"));

    const xss = await browser.execute(() => (window as { __xss?: boolean }).__xss);
    expect(xss).toBeUndefined();

    const saveFile = await browser.tauri.mock("save_file");
    await saveFile.mockResolvedValue(undefined);

    await browser.waitUntil(
      () =>
        browser.execute(() => {
          const state = window.__MD_EDITOR__?.getState();
          return Boolean(state && state.currentFilePath === "/tmp/md-editor-fixture/welcome.md");
        }),
      { timeout: 5_000, timeoutMsg: "file did not open" },
    );

    await browser.execute(() => {
      window.__MD_EDITOR__?.getState().updateContent("# Autosave\n\nChanged content.");
    });

    await browser.waitUntil(
      async () => {
        await saveFile.update();
        return saveFile.mock.calls.length > 0;
      },
      { timeout: 5_000, timeoutMsg: "autosave did not call save_file" },
    );

    expect(saveFile.mock.calls[0][0]).toEqual(expect.objectContaining({ path: FIXTURE_PATH }));
  });
});
