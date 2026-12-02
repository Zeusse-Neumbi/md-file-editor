export function formatDisplayPath(
  currentFilePath: string | null,
  workspacePath: string | null,
): string {
  if (!currentFilePath) return "No file open";
  if (workspacePath && currentFilePath.startsWith(workspacePath)) {
    return `.${currentFilePath.slice(workspacePath.length)}`;
  }
  return currentFilePath;
}
