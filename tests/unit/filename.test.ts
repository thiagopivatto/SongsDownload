import { describe, expect, it } from "vitest";
import { buildTrackFileName, sanitizePathSegment } from "@/modules/organizer/filename";

describe("filename sanitizer", () => {
  it("removes path traversal and reserved characters", () => {
    expect(sanitizePathSegment("..\\secret/track:*?")).toBe("secret track");
    expect(sanitizePathSegment("CON")).toBe("Unknown");
    expect(sanitizePathSegment("   ")).toBe("Unknown");
  });

  it("builds deterministic track filenames", () => {
    expect(
      buildTrackFileName({
        trackNumber: 2,
        title: "Song: Title",
        extension: ".FLAC",
      }),
    ).toBe("02 - Song Title.flac");
  });
});
