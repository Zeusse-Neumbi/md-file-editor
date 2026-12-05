function stripTrailingSeparators(path: string): string {
  return path.replace(/[\\/]+$/, "");
}

export function baseName(path: string | null): string {
  if (!path) return "";
  const trimmed = stripTrailingSeparators(path);
  if (!trimmed) return path;
  const parts = trimmed.split(/[\\/]/);
  return parts[parts.length - 1] || trimmed;
}

export function formatDisplayPath(
  currentFilePath: string | null,
  workspacePath: string | null,
): string {
  if (!currentFilePath) return "No file open";
  if (!workspacePath) return currentFilePath;

  const base = stripTrailingSeparators(workspacePath);
  if (!base) {
    // Workspace is the filesystem root ("/" or "\").
    const separator = currentFilePath[0];
    if (separator === "/" || separator === "\\") {
      return `./${currentFilePath.slice(1)}`;
    }
    return currentFilePath;
  }

  if (!currentFilePath.startsWith(base)) return currentFilePath;

  const separator = currentFilePath[base.length];
  if (separator !== "/" && separator !== "\\") {
    // `/home/u/ws2` is not inside `/home/u/ws`.
    return currentFilePath;
  }

  return `./${currentFilePath.slice(base.length + 1)}`;
}
