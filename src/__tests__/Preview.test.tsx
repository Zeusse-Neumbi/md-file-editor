import { convertFileSrc, isTauri } from "@tauri-apps/api/core";
import { dirname, join } from "@tauri-apps/api/path";
import { openUrl } from "@tauri-apps/plugin-opener";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { decodeLocalImagePath, isLocalRelativeImageSrc, Preview } from "../components/Preview";

vi.mock("@tauri-apps/api/core", () => ({
  convertFileSrc: vi.fn((path: string) => `asset://localhost/${path}`),
  isTauri: vi.fn(() => false),
}));

vi.mock("@tauri-apps/api/path", () => ({
  dirname: vi.fn(async (path: string) => path.slice(0, path.lastIndexOf("/"))),
  join: vi.fn(async (...parts: string[]) => parts.join("/")),
}));

vi.mock("@tauri-apps/plugin-opener", () => ({
  openUrl: vi.fn(async () => {}),
}));

const mockState = {
  currentContent: "# Hello Preview",
  currentFilePath: null as string | null,
  showToast: vi.fn(),
};

vi.mock("../stores/useEditorStore", () => ({
  useEditorStore: vi.fn((selector?: (s: Record<string, unknown>) => unknown) => {
    return selector ? selector(mockState as unknown as Record<string, unknown>) : mockState;
  }),
}));

function renderPreview() {
  const utils = render(<Preview />);
  act(() => {
    vi.advanceTimersByTime(200);
  });
  return utils;
}

async function renderPreviewAndFlush() {
  const utils = render(<Preview />);
  await act(async () => {
    vi.advanceTimersByTime(200);
  });
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  });
  return utils;
}

describe("Preview", () => {
  let openSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.useFakeTimers();
    mockState.currentContent = "# Hello Preview";
    mockState.currentFilePath = null;
    mockState.showToast.mockReset();
    vi.mocked(isTauri).mockReturnValue(false);
    vi.mocked(openUrl).mockClear();
    vi.mocked(convertFileSrc).mockClear();
    vi.mocked(dirname).mockClear();
    vi.mocked(join).mockClear();
    openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
  });

  afterEach(() => {
    vi.useRealTimers();
    openSpy.mockRestore();
  });

  it("renders markdown after debounce", () => {
    renderPreview();
    expect(screen.getByText("Hello Preview")).toBeTruthy();
  });

  it("renders empty content", () => {
    mockState.currentContent = "";
    const { container } = renderPreview();
    const previewDiv = container.querySelector(".md-preview");
    expect(previewDiv?.innerHTML).toBe("");
  });

  it("opens external links in the browser", () => {
    mockState.currentContent = "[Example](https://example.com)";
    renderPreview();

    const cancelled = fireEvent.click(screen.getByRole("link", { name: "Example" }));

    expect(cancelled).toBe(false);
    expect(window.open).toHaveBeenCalledWith(
      "https://example.com",
      "_blank",
      "noopener,noreferrer",
    );
    expect(openUrl).not.toHaveBeenCalled();
  });

  it("opens external links with the opener in Tauri", () => {
    vi.mocked(isTauri).mockReturnValue(true);
    mockState.currentContent = "[Example](https://example.com)";
    renderPreview();

    fireEvent.click(screen.getByRole("link", { name: "Example" }));

    expect(openUrl).toHaveBeenCalledWith("https://example.com");
    expect(window.open).not.toHaveBeenCalled();
  });

  it("opens mailto links with the opener in Tauri", () => {
    vi.mocked(isTauri).mockReturnValue(true);
    mockState.currentContent = "[Email](mailto:hello@example.com)";
    renderPreview();

    fireEvent.click(screen.getByRole("link", { name: "Email" }));

    expect(openUrl).toHaveBeenCalledWith("mailto:hello@example.com");
    expect(window.open).not.toHaveBeenCalled();
  });

  it("blocks javascript: links even if they reach the DOM", () => {
    mockState.currentContent = "plain text";
    const { container } = renderPreview();
    const preview = container.querySelector(".md-preview");
    preview?.insertAdjacentHTML("beforeend", '<a href="javascript:alert(1)">Bad link</a>');

    const cancelled = fireEvent.click(screen.getByRole("link", { name: "Bad link" }));

    expect(cancelled).toBe(false);
    expect(window.open).not.toHaveBeenCalled();
    expect(openUrl).not.toHaveBeenCalled();
  });

  it("prevents relative links from navigating", () => {
    mockState.currentContent = "[Notes](notes.md)";
    renderPreview();

    const cancelled = fireEvent.click(screen.getByRole("link", { name: "Notes" }));

    expect(cancelled).toBe(false);
    expect(window.open).not.toHaveBeenCalled();
    expect(openUrl).not.toHaveBeenCalled();
    expect(mockState.showToast).toHaveBeenCalledWith("Local links are not opened");
  });

  it("resolves relative images through the asset protocol in Tauri", async () => {
    vi.mocked(isTauri).mockReturnValue(true);
    mockState.currentFilePath = "/home/user/notes/readme.md";
    mockState.currentContent = "![diagram](images/diagram.png)";
    await renderPreviewAndFlush();

    const image = screen.getByRole("img", { name: "diagram" });
    expect(image).toHaveAttribute("src", "asset://localhost//home/user/notes/images/diagram.png");
    expect(dirname).toHaveBeenCalledWith("/home/user/notes/readme.md");
  });

  it("re-resolves relative images when the open file changes", async () => {
    vi.mocked(isTauri).mockReturnValue(true);
    mockState.currentFilePath = "/home/user/one/readme.md";
    mockState.currentContent = "![diagram](images/diagram.png)";
    const { rerender } = await renderPreviewAndFlush();

    const image = screen.getByRole("img", { name: "diagram" });
    expect(image).toHaveAttribute("src", "asset://localhost//home/user/one/images/diagram.png");

    mockState.currentFilePath = "/home/user/two/readme.md";
    rerender(<Preview />);
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(image).toHaveAttribute("src", "asset://localhost//home/user/two/images/diagram.png");
  });

  it("leaves remote images untouched", async () => {
    vi.mocked(isTauri).mockReturnValue(true);
    mockState.currentFilePath = "/home/user/notes/readme.md";
    mockState.currentContent = "![remote](https://example.com/diagram.png)";
    await renderPreviewAndFlush();

    const image = screen.getByRole("img", { name: "remote" });
    expect(image).toHaveAttribute("src", "https://example.com/diagram.png");
    expect(convertFileSrc).not.toHaveBeenCalled();
  });

  it("does not resolve images in browser mode", async () => {
    mockState.currentFilePath = "/home/user/notes/readme.md";
    mockState.currentContent = "![diagram](images/diagram.png)";
    await renderPreviewAndFlush();

    const image = screen.getByRole("img", { name: "diagram" });
    expect(image).toHaveAttribute("src", "images/diagram.png");
    expect(convertFileSrc).not.toHaveBeenCalled();
  });
});

describe("isLocalRelativeImageSrc", () => {
  it("accepts relative paths", () => {
    expect(isLocalRelativeImageSrc("diagram.png")).toBe(true);
    expect(isLocalRelativeImageSrc("./images/diagram.png")).toBe(true);
    expect(isLocalRelativeImageSrc("../images/diagram.png")).toBe(true);
    expect(isLocalRelativeImageSrc("images/diagram%20one.png")).toBe(true);
  });

  it("rejects URLs, fragments, and absolute paths", () => {
    expect(isLocalRelativeImageSrc("")).toBe(false);
    expect(isLocalRelativeImageSrc("#section")).toBe(false);
    expect(isLocalRelativeImageSrc("data:image/png;base64,abc")).toBe(false);
    expect(isLocalRelativeImageSrc("http://example.com/diagram.png")).toBe(false);
    expect(isLocalRelativeImageSrc("https://example.com/diagram.png")).toBe(false);
    expect(isLocalRelativeImageSrc("asset://localhost/diagram.png")).toBe(false);
    expect(isLocalRelativeImageSrc("blob:https://example.com/id")).toBe(false);
    expect(isLocalRelativeImageSrc("//example.com/diagram.png")).toBe(false);
    expect(isLocalRelativeImageSrc("/home/user/diagram.png")).toBe(false);
    expect(isLocalRelativeImageSrc("C:\\Users\\me\\diagram.png")).toBe(false);
    expect(isLocalRelativeImageSrc("\\\\server\\share\\diagram.png")).toBe(false);
  });
});

describe("decodeLocalImagePath", () => {
  it("decodes escaped characters", () => {
    expect(decodeLocalImagePath("images/diagram%20one.png")).toBe("images/diagram one.png");
  });

  it("drops query strings and fragments", () => {
    expect(decodeLocalImagePath("diagram.png?raw=1")).toBe("diagram.png");
    expect(decodeLocalImagePath("diagram.png#preview")).toBe("diagram.png");
  });

  it("keeps malformed escapes as-is", () => {
    expect(decodeLocalImagePath("100%.png")).toBe("100%.png");
  });
});
