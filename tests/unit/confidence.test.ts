import { describe, expect, it } from "vitest";
import { canAutoApply, scoreMatchConfidence } from "@/modules/metadata/confidence";

describe("metadata confidence", () => {
  it("treats exact ISRC as very high confidence", () => {
    expect(scoreMatchConfidence({ isrcExact: true }).label).toBe("very_high");
  });

  it("does not auto-apply ambiguous matches", () => {
    expect(canAutoApply(0.95, true)).toBe(false);
    expect(canAutoApply(0.95, false)).toBe(true);
  });
});
