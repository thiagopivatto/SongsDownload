export const instant = false;

import { CoverArt } from "@/components/music/cover-art";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";

export default async function AlbumsPage() {
  const session = await requireSession();
  const albums = await prisma.album.findMany({
    where: { userId: session.user.id, deletedAt: null },
    orderBy: { title: "asc" },
    take: 100,
    include: { artwork: { take: 1 } },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Álbuns</h1>
      {albums.length === 0 ? (
        <p className="text-sm text-muted-foreground">Os álbuns aparecem depois que você importa uma coleção.</p>
      ) : (
        <ul className="grid gap-2 md:grid-cols-2">
          {albums.map((album) => (
            <li key={album.id} className="flex items-center gap-3 rounded-lg border border-border p-4">
              <CoverArt src={album.artwork[0]?.url} alt={album.title} size="sm" />
              <span>{album.title}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
