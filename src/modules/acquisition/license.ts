const PERMITTED_LICENSE_MARKERS = [
  "creativecommons.org/licenses/by/",
  "creativecommons.org/licenses/by-sa/",
  "creativecommons.org/publicdomain/",
  "creativecommons.org/publicdomain/zero/",
  "creativecommons.org/publicdomain/mark/",
  "publicdomain",
  "cc0",
];

const BLOCKED_LICENSE_MARKERS = ["by-nc", "by-nd", "/by-nc", "/by-nd"];

export function licenseAllowsDownload(licenseUrl: string | null | undefined): boolean {
  if (!licenseUrl) {
    return false;
  }
  const normalized = licenseUrl.trim().toLowerCase();
  if (!normalized) {
    return false;
  }
  if (BLOCKED_LICENSE_MARKERS.some((marker) => normalized.includes(marker))) {
    return false;
  }
  if (normalized === "cc-by" || normalized === "cc by" || normalized === "cc-by-sa" || normalized === "cc by-sa") {
    return true;
  }
  return PERMITTED_LICENSE_MARKERS.some((marker) => normalized.includes(marker));
}

export function jamendoDownloadAllowed(flag: unknown): boolean {
  return flag === true || flag === "true" || flag === 1 || flag === "1";
}
