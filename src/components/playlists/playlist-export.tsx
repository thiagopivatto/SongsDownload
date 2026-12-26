"use client";

import { Button } from "@/components/ui/button";
import { buildM3u8 } from "@/modules/playlists/m3u";

export function PlaylistExport({
  collections,
}: {
  collections: Array<{
    id: string;
    title: string;
    tracks: Array<{ title: string; durationMs: number | null }>;
  }>;
}) {
  function download(collection: (typeof collections)[number]) {
    const content = buildM3u8(
      collection.tracks.map((track, index) => ({
        path: `${String(index + 1).padStart(2, "0")} - ${track.title}.flac`,
        title: track.title,
        durationSeconds: track.durationMs ? Math.round(track.durationMs / 1000) : -1,
      })),
    );
    const blob = new Blob([content], { type: "audio/x-mpegurl;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${collection.title}.m3u8`;
    link.click();
    URL.revokeObjectURL(url);
  }

  if (!collections.length) {
    return <p className="text-sm text-muted-foreground">Import a collection to export a playlist file.</p>;
  }

  return (
    <div className="space-y-2">
      {collections.map((collection) => (
        <div key={collection.id} className="flex items-center justify-between rounded-lg border border-border p-4">
          <div>
            <p className="font-medium">{collection.title}</p>
            <p className="text-sm text-muted-foreground">{collection.tracks.length} catalog tracks</p>
          </div>
          <Button type="button" variant="outline" onClick={() => download(collection)}>
            Export M3U8
          </Button>
        </div>
      ))}
    </div>
  );
}
