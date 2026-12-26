export const instant = false;

import Link from "next/link";
import { notFound } from "next/navigation";
import { CollectionPreview } from "@/components/collections/collection-preview";
import { BatchDownloadButton } from "@/components/music/batch-download-button";
import { CoverArt } from "@/components/music/cover-art";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { snapshotCoverUrl } from "@/modules/providers/coverartarchive";
import type { TrackSnapshot } from "@/types/catalog";

export default async function CollectionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireSession();
  const { id } = await params;
  const collection = await prisma.collection.findFirst({
    where: { id, userId: session.user.id },
    include: { items: { orderBy: { position: "asc" } } },
  });
  if (!collection) {
    notFound();
  }

  const items = collection.items.map((item) => {
    const snapshot = item.snapshot as TrackSnapshot;
    return {
      id: item.id,
      snapshot: {
        ...snapshot,
        artworkUrl: snapshotCoverUrl(snapshot, collection.type),
      },
    };
  });
  const artworkUrl = items.find((item) => item.snapshot.artworkUrl)?.snapshot.artworkUrl ?? null;
  const isArtistCollection = collection.type === "artist";
  const trackQueries = items.map((item) =>
    [item.snapshot.title, item.snapshot.artists[0]?.name].filter(Boolean).join(" "),
  );
  const albumRefs = items
    .filter((item) => item.snapshot.releaseId)
    .map((item) => ({
      releaseId: item.snapshot.releaseId as string,
      artist: item.snapshot.artists[0]?.name ?? collection.title,
    }));

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <CoverArt src={artworkUrl} alt={collection.title} size="lg" />
        <div className="min-w-0 space-y-3">
          <h1 className="text-2xl font-semibold tracking-tight">{collection.title}</h1>
          <p className="text-sm text-muted-foreground">
            {isArtistCollection
              ? "Estes são os álbuns. Baixar lote procura arquivos liberados em todas as músicas."
              : "Toque em Baixar ou use Baixar lote. Se a música for de gravadora, o arquivo não estará disponível."}
          </p>
          <BatchDownloadButton
            queries={isArtistCollection ? undefined : trackQueries}
            albums={isArtistCollection ? albumRefs : undefined}
            zipName={`${collection.title}.zip`}
          />
          <Button asChild variant="outline">
            <Link href="/scanner">Usar músicas da minha pasta</Link>
          </Button>
        </div>
      </div>
      <CollectionPreview items={items} albumMode={isArtistCollection} />
    </div>
  );
}
