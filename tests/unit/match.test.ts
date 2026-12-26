import { describe, expect, it } from "vitest";
import { archiveItemMatchesQuery } from "@/modules/acquisition/match";

describe("archive item matching", () => {
  it("accepts a title or artist that contains the search", () => {
    expect(
      archiveItemMatchesQuery({ title: "Pixelland - Kevin MacLeod", creator: "Kevin MacLeod" }, "Kevin MacLeod"),
    ).toBe(true);
  });

  it("rejects compilations that only mention the artist among many others", () => {
    expect(
      archiveItemMatchesQuery(
        {
          title: "1970's to 2010's rock",
          creator: "Linkin park, Nirvana ,Skillet, Three Days Grace, Jimi Hendrix",
        },
        "Skillet",
      ),
    ).toBe(false);
  });

  it("rejects mashups unless the search asks for them", () => {
    expect(
      archiveItemMatchesQuery(
        {
          title: "Riot x Feel Invincible Remake (Three Days Grace x Skillet Mashup)",
          creator: "ThreeLinkinSkillets",
        },
        "Skillet",
      ),
    ).toBe(false);
  });
});
