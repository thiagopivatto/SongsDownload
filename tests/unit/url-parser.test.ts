import { describe, expect, it } from "vitest";
import { parseCatalogUrl } from "@/modules/collections/url-parser";

describe("catalog URL parser", () => {
  it("parses MusicBrainz release URLs", () => {
    expect(parseCatalogUrl("https://musicbrainz.org/release/76df3287-6cda-33eb-8e9a-044b5e15ffdd")).toEqual({
      provider: "musicbrainz",
      type: "release",
      id: "76df3287-6cda-33eb-8e9a-044b5e15ffdd",
      sourceUrl: "https://musicbrainz.org/release/76df3287-6cda-33eb-8e9a-044b5e15ffdd",
    });
  });

  it("parses Spotify album URLs without treating them as downloads", () => {
    const parsed = parseCatalogUrl("https://open.spotify.com/album/123abc");
    expect(parsed?.provider).toBe("spotify");
    expect(parsed?.type).toBe("release");
  });

  it("rejects unknown hosts", () => {
    expect(parseCatalogUrl("https://example.com/track/1")).toBeNull();
  });
});
