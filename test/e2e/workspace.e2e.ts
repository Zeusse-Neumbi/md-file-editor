import { browser, expect } from "@wdio/globals";

const APP_URL = "http://localhost:1420";
const WORKSPACE_PATH = "/tmp/md-editor-fixture/workspace";

interface WorkspaceEntry {
  name: string;
  path: string;
  is_dir: boolean;
  is_markdown: boolean;
}

const WORKSPACE_ENTRIES: WorkspaceEntry[] = [
  {
    name: "nested",
    path: `${WORKSPACE_PATH}/nested`,
    is_dir: true,
    is_markdown: false,
  },
  {
    name: "notes.v2",
    path: `${WORKSPACE_PATH}/notes.v2`,
    is_dir: true,
    is_markdown: false,
  },
  {
    name: "guide.markdown",
    path: `${WORKSPACE_PATH}/guide.markdown`,
    is_dir: false,
    is_markdown: true,
  },
  {
    name: "security.md",
    path: `${WORKSPACE_PATH}/security.md`,
    is_dir: false,
    is_markdown: true,
  },
  {
    name: "welcome.md",
    path: `${WORKSPACE_PATH}/welcome.md`,
    is_dir: false,
    is_markdown: true,
  },
  {
    name: "notes.txt",
    path: `${WORKSPACE_PATH}/notes.txt`,
    is_dir: false,
    is_markdown: false,
  },
];

async function mockDirectoryPicker(path: string) {
  const dialog = await browser.tauri.mock("plugin:dialog|open");
  await dialog.mockResolvedValue(path);
}

async function sidebarButton(name: string) {
  const sidebar = await $('[data-testid="sidebar"]');
  await sidebar.waitForDisplayed();

  const buttons = await $$('[data-testid="sidebar"] button');
  for (const button of buttons) {
    if ((await button.getText()).includes(name)) {
      return button;
    }
  }

  throw new Error(`Sidebar entry not found: ${name}`);
}

describe("Workspace sidebar", () => {
  beforeEach(async () => {
    await browser.url(APP_URL);
    await $('[data-testid="titlebar"]').waitForDisplayed();
    await browser.tauri.restoreAllMocks();
  });

  it("shows Markdown entries and keeps a .txt entry out of the sidebar", async () => {
    await mockDirectoryPicker(WORKSPACE_PATH);

    const openDirectory = await browser.tauri.mock("open_directory");
    await openDirectory.mockResolvedValue(WORKSPACE_ENTRIES);

    const openFile = await browser.tauri.mock("open_file");
    await openFile.mockImplementation((request: unknown) => {
      const { path } = request as { path: string };
      return {
        path,
        content: path.endsWith("guide.markdown")
          ? "# Guide\n\nMarkdown extension."
          : "# Welcome\n\nWorkspace file.",
        is_modified: false,
      };
    });

    await $("button=Open folder").click();

    const sidebar = await $('[data-testid="sidebar"]');
    await sidebar.waitForDisplayed();
    expect(await sidebar.getText()).toContain("welcome.md");
    expect(await sidebar.getText()).toContain("security.md");
    expect(await sidebar.getText()).toContain("guide.markdown");
    expect(await sidebar.getText()).not.toContain("notes.txt");

    expect(await $("button=notes.txt").isExisting()).toBe(false);
    expect(await (await sidebarButton("nested")).isEnabled()).toBe(false);
    expect(await (await sidebarButton("notes.v2")).isEnabled()).toBe(false);
    expect(await (await sidebarButton("welcome.md")).isEnabled()).toBe(true);

    await openDirectory.update();
    expect(openDirectory.mock.calls[0][0]).toEqual({ path: WORKSPACE_PATH });

    await (await sidebarButton("welcome.md")).click();
    await expect($('[data-testid="markdown-preview"]')).toHaveText(
      expect.stringContaining("Workspace file."),
    );

    await openFile.update();
    expect(openFile.mock.calls[0][0]).toEqual({
      path: `${WORKSPACE_PATH}/welcome.md`,
    });
  });

  it("opens a workspace folder whose name contains a dot", async () => {
    const folderPath = `${WORKSPACE_PATH}/notes.v2`;

    const getPathKind = await browser.tauri.mock("get_path_kind");
    await getPathKind.mockResolvedValue("directory");

    const openDirectory = await browser.tauri.mock("open_directory");
    await openDirectory.mockResolvedValue([
      {
        name: "readme.md",
        path: `${folderPath}/readme.md`,
        is_dir: false,
        is_markdown: true,
      },
    ]);

    await mockDirectoryPicker(folderPath);

    const kind = await browser.execute(
      (path) => window.__TAURI_INTERNALS__?.invoke("get_path_kind", { path }),
      folderPath,
    );
    expect(kind).toBe("directory");

    await getPathKind.update();
    expect(getPathKind.mock.calls[0][0]).toEqual({ path: folderPath });

    await $("button=Open folder").click();

    const sidebar = await $('[data-testid="sidebar"]');
    await sidebar.waitForDisplayed();
    expect(await sidebar.getText()).toContain("readme.md");

    await openDirectory.update();
    expect(openDirectory.mock.calls[0][0]).toEqual({ path: folderPath });
  });

  it("opens a .markdown entry as Markdown", async () => {
    const markdownPath = `${WORKSPACE_PATH}/guide.markdown`;

    await mockDirectoryPicker(WORKSPACE_PATH);

    const openDirectory = await browser.tauri.mock("open_directory");
    await openDirectory.mockResolvedValue([
      {
        name: "guide.markdown",
        path: markdownPath,
        is_dir: false,
        is_markdown: true,
      },
    ]);

    const openFile = await browser.tauri.mock("open_file");
    await openFile.mockResolvedValue({
      path: markdownPath,
      content: "# Guide\n\nMarkdown extension.",
      is_modified: false,
    });

    await $("button=Open folder").click();
    await (await sidebarButton("guide.markdown")).click();

    await expect($('[data-testid="markdown-preview"]')).toHaveText(
      expect.stringContaining("Markdown extension."),
    );
    await expect($('[data-testid="titlebar"]')).toHaveText(
      expect.stringContaining("./guide.markdown"),
    );

    await openFile.update();
    expect(openFile.mock.calls[0][0]).toEqual({ path: markdownPath });
  });
});
