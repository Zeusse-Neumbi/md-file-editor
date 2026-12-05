import { convertFileSrc, isTauri } from "@tauri-apps/api/core";
import { dirname, join } from "@tauri-apps/api/path";
import { openUrl } from "@tauri-apps/plugin-opener";
import { useCallback, useEffect, useRef, useState } from "react";
import { renderMarkdown } from "../lib/markdown";
import { useEditorStore } from "../stores/useEditorStore";
import "../styles/preview.css";

const EXTERNAL_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);
const URL_SCHEME = /^([A-Za-z][A-Za-z0-9+.-]*):/;

/**
 * Only plain relative image references are resolved against the open file.
 * URLs with a scheme, fragments, protocol-relative sources, and absolute
 * paths are left untouched.
 */
export function isLocalRelativeImageSrc(src: string): boolean {
  const value = src.trim();
  if (!value || value.startsWith("#") || value.startsWith("?")) return false;
  if (value.startsWith("//") || value.startsWith("/") || value.startsWith("\\")) return false;
  // Covers data:, http:, https:, asset:, blob:, file:, and Windows drive paths.
  if (URL_SCHEME.test(value)) return false;
  return true;
}

/** Strip URL query/fragment markers and decode escaped path characters. */
export function decodeLocalImagePath(src: string): string {
  const path = src.split(/[?#]/, 1)[0];
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

export function Preview() {
  const currentContent = useEditorStore((s) => s.currentContent);
  const currentFilePath = useEditorStore((s) => s.currentFilePath);
  const showToast = useEditorStore((s) => s.showToast);
  const [renderedHtml, setRenderedHtml] = useState("");
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const originalImageSources = useRef(new WeakMap<HTMLImageElement, string>());

  const updatePreview = useCallback((content: string) => {
    setRenderedHtml(renderMarkdown(content));
  }, []);

  // Debounce preview updates (200ms)
  useEffect(() => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }
    debounceTimer.current = setTimeout(() => {
      updatePreview(currentContent);
    }, 200);

    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, [currentContent, updatePreview]);

  // Resolve relative image sources against the open file so local diagrams
  // load through Tauri's scoped asset protocol instead of the app origin.
  useEffect(() => {
    const container = previewRef.current;
    if (!renderedHtml || !container || !currentFilePath || !isTauri()) return;

    let cancelled = false;
    const images = Array.from(container.querySelectorAll<HTMLImageElement>("img[src]"));

    void (async () => {
      try {
        const baseDir = await dirname(currentFilePath);
        await Promise.all(
          images.map(async (image) => {
            // Remember the source from before conversion so switching files
            // with identical Markdown re-resolves it against the new folder.
            const src =
              originalImageSources.current.get(image) ?? image.getAttribute("src")?.trim();
            if (!src || !isLocalRelativeImageSrc(src)) return;

            try {
              const filePath = await join(baseDir, decodeLocalImagePath(src));
              if (!cancelled) {
                originalImageSources.current.set(image, src);
                image.setAttribute("src", convertFileSrc(filePath));
              }
            } catch {
              // Keep the original source for this image only.
            }
          }),
        );
      } catch {
        // Leave the original source in place. The asset scope and CSP still
        // prevent disallowed paths from loading.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [renderedHtml, currentFilePath]);

  // Keep navigation inside the editor: preview links open in the user's
  // browser, while relative/local links are blocked explicitly.
  const handlePreviewClick = useCallback(
    (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;

      event.preventDefault();

      const href = anchor.getAttribute("href")?.trim() ?? "";
      if (!href) return;

      const absoluteHref = href.startsWith("//") ? `https:${href}` : href;
      const scheme = URL_SCHEME.exec(absoluteHref)?.[1].toLowerCase();
      if (!scheme) {
        showToast("Local links are not opened");
        return;
      }

      if (!EXTERNAL_PROTOCOLS.has(`${scheme}:`)) {
        // javascript:, data:, file:, and other active or local schemes are
        // blocked even if a sanitizer change ever lets one through.
        return;
      }

      if (isTauri()) {
        void openUrl(absoluteHref).catch(() => {
          showToast("Could not open link", "error");
        });
        return;
      }

      window.open(absoluteHref, "_blank", "noopener,noreferrer");
    },
    [showToast],
  );

  useEffect(() => {
    const container = previewRef.current;
    if (!container) return;

    container.addEventListener("click", handlePreviewClick);
    return () => {
      container.removeEventListener("click", handlePreviewClick);
    };
  }, [handlePreviewClick]);

  const isEmpty = currentContent.trim().length === 0;

  return (
    <div className="h-full flex-1 overflow-y-auto bg-canvas">
      <div className="md-preview" data-testid="markdown-preview" ref={previewRef}>
        {isEmpty ? (
          <p className="preview-empty">Nothing to preview yet.</p>
        ) : (
          // biome-ignore lint/security/noDangerouslySetInnerHtml: renderedHtml is sanitized by renderMarkdown (DOMPurify).
          <div dangerouslySetInnerHTML={{ __html: renderedHtml }} />
        )}
      </div>
    </div>
  );
}
