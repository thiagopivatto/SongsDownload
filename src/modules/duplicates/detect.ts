import type { LocalFileRecord } from "@/modules/library/idb";

export type DuplicateKind =
  | "exact"
  | "same_recording_different_format"
  | "same_recording_different_quality"
  | "similar_metadata";

export type DuplicateGroupResult = {
  id: string;
  kind: DuplicateKind;
  members: LocalFileRecord[];
};

function normalize(value: string | null | undefined) {
  return (value ?? "").trim().toLowerCase();
}

export function detectDuplicates(files: LocalFileRecord[]): DuplicateGroupResult[] {
  const groups: DuplicateGroupResult[] = [];
  const byHash = new Map<string, LocalFileRecord[]>();
  const byIdentity = new Map<string, LocalFileRecord[]>();
  const byTitleDuration = new Map<string, LocalFileRecord[]>();

  for (const file of files) {
    if (file.contentHash) {
      const list = byHash.get(file.contentHash) ?? [];
      list.push(file);
      byHash.set(file.contentHash, list);
    }
    const identity = [
      normalize(file.metadata?.artist),
      normalize(file.metadata?.title),
      normalize(file.metadata?.album),
    ].join("|");
    if (identity !== "||") {
      const list = byIdentity.get(identity) ?? [];
      list.push(file);
      byIdentity.set(identity, list);
    }
    if (file.metadata?.title && file.durationMs) {
      const key = `${normalize(file.metadata.title)}|${Math.round(file.durationMs / 1000)}`;
      const list = byTitleDuration.get(key) ?? [];
      list.push(file);
      byTitleDuration.set(key, list);
    }
  }

  for (const [hash, members] of byHash) {
    if (members.length > 1) {
      groups.push({ id: `exact:${hash}`, kind: "exact", members });
    }
  }

  for (const [identity, members] of byIdentity) {
    if (members.length < 2) continue;
    const formats = new Set(members.map((member) => member.format));
    const bitrates = new Set(members.map((member) => member.metadata?.bitrate ?? 0));
    const hashes = new Set(members.map((member) => member.contentHash));
    if (hashes.size === 1) continue;
    groups.push({
      id: `meta:${identity}`,
      kind:
        formats.size > 1
          ? "same_recording_different_format"
          : bitrates.size > 1
            ? "same_recording_different_quality"
            : "similar_metadata",
      members,
    });
  }

  for (const [key, members] of byTitleDuration) {
    if (members.length < 2) continue;
    if (groups.some((group) => group.members.every((member) => members.includes(member)))) {
      continue;
    }
    groups.push({ id: `title:${key}`, kind: "similar_metadata", members });
  }

  return groups;
}
