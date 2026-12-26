"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CoverArt } from "@/components/music/cover-art";
import { DownloadButton } from "@/components/music/download-button";
import { Button } from "@/components/ui/button";
import type { TrackSnapshot } from "@/types/catalog";

type PreviewItem = {
  id: string;
  snapshot: TrackSnapshot;
};

export function CollectionPreview({
  items,
  albumMode = false,
}: {
  items: PreviewItem[];
  albumMode?: boolean;
}) {
  const router = useRouter();
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function openAlbum(snapshot: TrackSnapshot) {
    if (!snapshot.releaseId) {
      setError("Este álbum não tem identificador para abrir as músicas.");
      return;
    }
    setOpeningId(snapshot.releaseId);
    setError(null);
    try {
      const response = await fetch("/api/v1/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: `https://musicbrainz.org/release/${snapshot.releaseId}`,
          provider: "musicbrainz",
          type: "release",
          id: snapshot.releaseId,
        }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) {
        throw new Error(payload.error?.message ?? "Não foi possível abrir o álbum.");
      }
      router.push(`/collections/${payload.data.collectionId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível abrir o álbum.");
    } finally {
      setOpeningId(null);
    }
  }

  return (
    <div className="space-y-3">
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <ul className="divide-y divide-border rounded-xl border border-border">
        {items.map((row) => {
          const artist = row.snapshot.artists[0]?.name ?? "";
          const downloadQuery = [row.snapshot.title, artist].filter(Boolean).join(" ");
          return (
            <li key={row.id} className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
              <CoverArt src={row.snapshot.artworkUrl} alt={row.snapshot.title} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{row.snapshot.title}</p>
                <p className="truncate text-sm text-muted-foreground">{artist || "Artista desconhecido"}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                {albumMode ? (
                  <Button
                    type="button"
                    size="sm"
                    disabled={openingId === row.snapshot.releaseId}
                    onClick={() => openAlbum(row.snapshot)}
                  >
                    {openingId === row.snapshot.releaseId ? "Aguarde" : "Ver músicas"}
                  </Button>
                ) : (
                  <DownloadButton query={downloadQuery} />
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
