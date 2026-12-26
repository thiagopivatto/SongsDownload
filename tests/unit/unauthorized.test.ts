import { describe, expect, it } from "vitest";
import { archiveUploadLooksUnauthorized } from "@/modules/acquisition/unauthorized";

describe("unauthorized archive uploads", () => {
  it("rejects a commercial rip tagged as public domain", () => {
    expect(
      archiveUploadLooksUnauthorized({
        collections: ["opensource_audio", "community"],
        description: "Where you can get MP3 & MP4 video download",
        creator: "1000",
        licenseUrl: "https://creativecommons.org/publicdomain/mark/1.0/",
        files: [{ album: "Victorious", artist: "Skillet", track: "11" }],
      }),
    ).toBe(true);
  });

  it("rejects a folksoundomy upload of a commercial band song", () => {
    expect(
      archiveUploadLooksUnauthorized({
        collections: ["folksoundomy_audio_y2k", "folksoundomy"],
        description: "Song by the band Skillet.",
        creator: "Skillet",
        licenseUrl: "https://creativecommons.org/licenses/by-nc-nd/4.0/",
        files: [{ album: "Victorious", artist: "Skillet", track: "1" }],
      }),
    ).toBe(true);
  });

  it("allows a Creative Commons track without commercial album tags", () => {
    expect(
      archiveUploadLooksUnauthorized({
        collections: ["opensource_audio", "community"],
        description: "An 8-bit song created by Kevin MacLeod on November 15, 2015.",
        creator: "Kevin MacLeod",
        licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
        files: [{ artist: "Kevin MacLeod", track: "01" }],
      }),
    ).toBe(false);
  });
});
