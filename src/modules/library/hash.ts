export async function hashBlob(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function hashFilePrefix(file: File, maxBytes = 1024 * 1024): Promise<string> {
  const slice = file.slice(0, Math.min(file.size, maxBytes));
  const prefix = await hashBlob(slice);
  return `${file.size}:${prefix}`;
}
