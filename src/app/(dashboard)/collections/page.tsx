export const instant = false;

import Link from "next/link";
import { CoverArt } from "@/components/music/cover-art";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { snapshotCoverUrl } from "@/modules/providers/coverartarchive";
import type { TrackSnapshot } from "@/types/catalog";

export default async function CollectionsPage() {
  const session = await requireSession();
  const collections = await prisma.collection.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      _count: { select: { items: true } },
      items: { orderBy: { position: "asc" }, take: 1 },
    },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Guardados</h1>
      <p className="text-sm text-muted-foreground">Listas que você guardou. Isto não baixa a música.</p>
      {collections.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nada guardado ainda.{" "}
          <Link href="/downloads" className="text-primary hover:underline">
            Baixar
          </Link>
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border">
          {collections.map((collection) => {
            const snapshot = collection.items[0]?.snapshot as TrackSnapshot | undefined;
            const artworkUrl = snapshot ? snapshotCoverUrl(snapshot, collection.type) : null;
            return (
              <li key={collection.id}>
                <Link href={`/collections/${collection.id}`} className="flex items-center gap-3 p-3 hover:bg-accent/50">
                  <CoverArt src={artworkUrl} alt={collection.title} />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{collection.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {collection._count.items} {collection._count.items === 1 ? "item" : "itens"}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
