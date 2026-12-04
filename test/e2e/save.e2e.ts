import { browser, expect } from "@wdio/globals";

const APP_URL = "http://localhost:1420";
const FILE_PATH = "/tmp/md-editor-fixture/save-me.md";
const ORIGINAL_CONTENT = "# Save me\n\nOriginal content.";
const MODIFIED_CONTENT = "# Save me\n\nChanged content.";
const SAVE_MODIFIER = process.platform === "darwin" ? "Meta" : "Control";

async function openMockedFile() {
  const dialog = await browser.tauri.mock("plugin:dialog|open");
  await dialog.mockResolvedValue(FILE_PATH);

  const openFile = await browser.tauri.mock("open_file");
  await openFile.mockResolvedValue({
    path: FILE_PATH,
    content: ORIGINAL_CONTENT,
    is_modified: false,
  });

  await $("button=Open file").click();
  await expect($('[data-testid="markdown-preview"]')).toHaveText(
    expect.stringContaining("Original content."),
  );
}

describe("Save shortcut", () => {
  beforeEach(async () => {
    await browser.url(APP_URL);
    await $('[data-testid="titlebar"]').waitForDisplayed();
    await browser.tauri.restoreAllMocks();
  });

  it("saves immediately with Ctrl/Cmd+S and reports Saved", async () => {
    await openMockedFile();

    const saveFile = await browser.tauri.mock("save_file");
    await saveFile.mockResolvedValue(undefined);

    await browser.execute((content) => {
      window.__MD_EDITOR__?.getState().setAutosaveEnabled(false);
      window.__MD_EDITOR__?.getState().updateContent(content);
    }, MODIFIED_CONTENT);

    const status = await $('[data-testid="save-status"]');
    await expect(status).toHaveText("Unsaved");

    const editor = await $(".cm-content");
    await editor.click();
    await browser.keys([SAVE_MODIFIER, "s"]);

    await expect(status).toHaveText("Saved");
    expect(await status.getAttribute("title")).toBe("Saved");

    await saveFile.update();
    expect(saveFile.mock.calls).toHaveLength(1);
    expect(saveFile.mock.calls[0][0]).toEqual({
      path: FILE_PATH,
      content: MODIFIED_CONTENT,
    });
  });
});
