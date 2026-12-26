export const instant = false;

import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { PlaylistExport } from "@/components/playlists/playlist-export";

export default async function PlaylistsPage() {
  const session = await requireSession();
  const playlists = await prisma.playlist.findMany({
    where: { userId: session.user.id, deletedAt: null },
    orderBy: { name: "asc" },
    include: { tracks: { include: { track: true }, orderBy: { position: "asc" } } },
  });
  const collections = await prisma.collection.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    take: 20,
    include: { items: { orderBy: { position: "asc" } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Playlists</h1>
        <p className="text-sm text-muted-foreground">
          Export UTF-8 M3U8 files with relative paths. One audio file can belong to multiple playlists.
        </p>
      </div>
      <PlaylistExport
        collections={collections.map((collection) => ({
          id: collection.id,
          title: collection.title,
          tracks: collection.items.map((item) => {
            const snapshot = item.snapshot as { title?: string; durationMs?: number | null };
            return {
              title: snapshot.title ?? "Untitled",
              durationMs: snapshot.durationMs ?? null,
            };
          }),
        }))}
      />
      {playlists.length === 0 ? (
        <p className="text-sm text-muted-foreground">No saved playlists yet. Export a collection as M3U8 to start.</p>
      ) : (
        <ul className="space-y-2">
          {playlists.map((playlist) => (
            <li key={playlist.id} className="rounded-lg border border-border p-4">
              {playlist.name} · {playlist.tracks.length} tracks
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
