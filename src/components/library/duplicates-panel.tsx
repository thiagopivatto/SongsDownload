"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { detectDuplicates, type DuplicateGroupResult } from "@/modules/duplicates/detect";
import { listFiles } from "@/modules/library/idb";

export function DuplicatesPanel() {
  const [groups, setGroups] = useState<DuplicateGroupResult[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    listFiles().then((files) => {
      setGroups(detectDuplicates(files));
      setLoaded(true);
    });
  }, []);

  if (!loaded) {
    return <p className="text-sm text-muted-foreground">Checking local index...</p>;
  }
  if (!groups.length) {
    return (
      <p className="text-sm text-muted-foreground">
        No duplicate candidates in the local index. Scan a folder first. Files are never deleted automatically.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <div key={group.id} className="rounded-lg border border-border p-4">
          <div className="mb-2 flex items-center gap-2">
            <Badge variant="warning">{group.kind}</Badge>
            <span className="text-sm text-muted-foreground">{group.members.length} files</span>
          </div>
          <ul className="space-y-1 text-sm">
            {group.members.map((member) => (
              <li key={member.id}>
                {member.relativePath} · {member.format ?? "unknown"} · {member.metadata?.bitrate ?? "?"} bps
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
