import { describe, expect, it } from "vitest";
import { safeDownloadName } from "@/modules/acquisition/browser-download";

describe("download file names", () => {
  it("removes characters that break saved files", () => {
    expect(safeDownloadName('Pixelland: Kevin/MacLeod?.mp3')).toBe("Pixelland_ Kevin_MacLeod_.mp3");
  });
});
