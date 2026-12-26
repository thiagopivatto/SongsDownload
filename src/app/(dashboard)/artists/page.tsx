export const instant = false;

import { CoverArt } from "@/components/music/cover-art";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";

export default async function ArtistsPage() {
  const session = await requireSession();
  const artists = await prisma.artist.findMany({
    where: { userId: session.user.id, deletedAt: null },
    orderBy: { name: "asc" },
    take: 100,
    include: {
      albumLinks: {
        take: 1,
        include: { album: { include: { artwork: { take: 1 } } } },
      },
    },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Artistas</h1>
      {artists.length === 0 ? (
        <p className="text-sm text-muted-foreground">Os artistas aparecem depois que você importa uma coleção.</p>
      ) : (
        <ul className="grid gap-2 md:grid-cols-2">
          {artists.map((artist) => (
            <li key={artist.id} className="flex items-center gap-3 rounded-lg border border-border p-4">
              <CoverArt src={artist.albumLinks[0]?.album.artwork[0]?.url} alt={artist.name} size="sm" />
              <span>{artist.name}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
