import { describe, expect, it } from "vitest";
import { getProviderRegistry } from "@/modules/providers/registry";

describe("provider registry", () => {
  it("never marks streaming catalogs as downloadable", () => {
    const providers = getProviderRegistry();
    for (const id of ["spotify", "youtube", "deezer", "tidal", "apple_music"]) {
      const provider = providers.find((item) => item.id === id);
      expect(provider?.audioDownload).toBe(false);
    }
  });

  it("keeps MusicBrainz available without commercial credentials", () => {
    const musicbrainz = getProviderRegistry().find((item) => item.id === "musicbrainz");
    expect(musicbrainz?.configured).toBe(true);
  });
});
