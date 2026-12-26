const WINDOWS_RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;

export function sanitizePathSegment(input: string, fallback = "Unknown"): string {
  const cleaned = input
    .normalize("NFC")
    .replace(/\.\./g, " ")
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[. ]+$/g, "");

  if (!cleaned || WINDOWS_RESERVED.test(cleaned) || cleaned === "." || cleaned === "..") {
    return fallback;
  }

  return cleaned.slice(0, 120);
}

export function buildTrackFileName(options: {
  trackNumber?: number | null;
  title: string;
  extension: string;
}): string {
  const number =
    typeof options.trackNumber === "number" && options.trackNumber > 0
      ? String(options.trackNumber).padStart(2, "0")
      : "00";
  const title = sanitizePathSegment(options.title, "Untitled");
  const extension = options.extension.replace(/^\./, "").toLowerCase();
  return `${number} - ${title}.${extension}`;
}
