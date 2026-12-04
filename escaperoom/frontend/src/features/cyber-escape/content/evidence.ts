/** Extracts the Base64 body from the public intercepted-note exhibit. */
export function interceptedFileBody(evidence: string): string {
  const lines = evidence.split("\n");
  const start = lines.findIndex((line) => line.startsWith("-----BEGIN"));
  const end = lines.findIndex((line) => line.startsWith("-----END"));
  if (start < 0 || end <= start) {
    return "";
  }
  return lines.slice(start + 1, end).join("");
}
