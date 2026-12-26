import { describe, expect, it } from "vitest";
import { buildM3u8, parseM3u } from "@/modules/playlists/m3u";
import { buildOrganizedRelativePath } from "@/modules/organizer/paths";

describe("playlist and organization", () => {
  it("writes UTF-8 m3u8 content", () => {
    const content = buildM3u8([{ path: "Music/Artist/01 - Song.flac", title: "Song", durationSeconds: 12 }]);
    expect(content.startsWith("#EXTM3U")).toBe(true);
    expect(parseM3u(content)).toEqual(["Music/Artist/01 - Song.flac"]);
  });

  it("builds deterministic organized paths", () => {
    expect(
      buildOrganizedRelativePath({
        artist: "AC/DC",
        album: "Back in Black",
        year: 1980,
        title: "Hells Bells",
        trackNumber: 1,
        extension: "flac",
      }),
    ).toBe("Music/AC DC/1980 - Back in Black/01 - Hells Bells.flac");
  });
});
