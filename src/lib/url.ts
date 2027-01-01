export function isSafeInternalPath(target: string | null | undefined): string | null {
  if (!target || typeof target !== "string") return null;
  const trimmed = target.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\")
  ) {
    return null;
  }
  return trimmed;
}
