import { describe, expect, it } from "vitest";
import { coverArtUrl, snapshotCoverUrl } from "@/modules/providers/coverartarchive";

describe("cover art urls", () => {
  it("builds Cover Art Archive front covers", () => {
    expect(coverArtUrl("release", "abc")).toBe("https://coverartarchive.org/release/abc/front-250");
    expect(coverArtUrl("release-group", "xyz")).toBe(
      "https://coverartarchive.org/release-group/xyz/front-250",
    );
  });

  it("falls back to a release-group cover for artist collections", () => {
    expect(
      snapshotCoverUrl({ artworkUrl: null, releaseId: "group-1" }, "artist"),
    ).toBe("https://coverartarchive.org/release-group/group-1/front-250");
  });
});
