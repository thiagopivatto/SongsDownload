import { describe, expect, it } from "vitest";
import { detectDuplicates } from "@/modules/duplicates/detect";
import type { LocalFileRecord } from "@/modules/library/idb";

function file(partial: Partial<LocalFileRecord> & Pick<LocalFileRecord, "id" | "displayName">): LocalFileRecord {
  return {
    libraryId: "lib",
    relativePath: partial.displayName,
    sizeBytes: 10,
    contentHash: null,
    format: "flac",
    durationMs: 180000,
    metadata: null,
    missingFields: [],
    issues: [],
    updatedAt: "2026-01-01",
    ...partial,
  };
}

describe("duplicate detection", () => {
  it("groups exact hashes", () => {
    const groups = detectDuplicates([
      file({ id: "1", displayName: "a.flac", contentHash: "abc" }),
      file({ id: "2", displayName: "b.flac", contentHash: "abc" }),
    ]);
    expect(groups.some((group) => group.kind === "exact")).toBe(true);
  });
});
