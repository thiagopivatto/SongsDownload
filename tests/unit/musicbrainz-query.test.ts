import { describe, expect, it } from "vitest";
import { buildMusicBrainzQuery } from "@/modules/providers/musicbrainz";

describe("MusicBrainz query builder", () => {
  it("combines artist and title when the search has more than one word", () => {
    expect(buildMusicBrainzQuery("Skillet Comatose", "release")).toContain("artist:(Skillet)");
    expect(buildMusicBrainzQuery("Skillet Comatose", "release")).toContain("release:(Comatose)");
  });

  it("keeps a single artist name unchanged", () => {
    expect(buildMusicBrainzQuery("Skillet", "artist")).toBe("Skillet");
  });

  it("prefers the artist when a song search has one word", () => {
    expect(buildMusicBrainzQuery("Skillet", "recording")).toContain("artist:(Skillet)");
    expect(buildMusicBrainzQuery("Skillet", "recording")).toContain("recording:(Skillet)");
  });
});
