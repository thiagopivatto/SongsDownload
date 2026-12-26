"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CoverArt } from "@/components/music/cover-art";
import { DownloadButton } from "@/components/music/download-button";
import type { NormalizedSearchHit } from "@/modules/providers/musicbrainz";
import { cn } from "@/lib/utils";

const TYPES = [
  { id: "recording", label: "Músicas" },
  { id: "release", label: "Álbuns" },
  { id: "artist", label: "Artistas" },
] as const;

export function DiscoverSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [type, setType] = useState<(typeof TYPES)[number]["id"]>("recording");
  const [hits, setHits] = useState<NormalizedSearchHit[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);

  async function loadMissingCovers(results: NormalizedSearchHit[]) {
    for (const hit of results.slice(0, 5)) {
      if (hit.artworkUrl) continue;
      try {
        const response = await fetch(`/api/v1/search/cover?type=${hit.type}&id=${encodeURIComponent(hit.id)}`);
        const payload = await response.json();
        const artworkUrl = payload?.data?.artworkUrl as string | null | undefined;
        if (!artworkUrl) continue;
        setHits((current) =>
          current.map((item) => (item.id === hit.id && item.type === hit.type ? { ...item, artworkUrl } : item)),
        );
      } catch {
        // Keep the letter fallback when a cover cannot be loaded.
      }
    }
  }

  async function onSearch(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const params = new URLSearchParams({ q: query, type });
      const response = await fetch(`/api/v1/search?${params.toString()}`);
      const payload = await response.json();
      if (!response.ok || !payload.success) {
        throw new Error(payload.error?.message ?? "A busca falhou.");
      }
      const results = payload.data.hits as NormalizedSearchHit[];
      setHits(results);
      void loadMissingCovers(results);
    } catch (err) {
      setHits([]);
      setError(err instanceof Error ? err.message : "A busca falhou.");
    } finally {
      setPending(false);
    }
  }

  async function importHit(hit: NormalizedSearchHit) {
    setImportingId(hit.id);
    setError(null);
    try {
      const response = await fetch("/api/v1/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: `https://musicbrainz.org/${hit.type}/${hit.id}`,
          provider: "musicbrainz",
          type: hit.type,
          id: hit.id,
        }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) {
        throw new Error(payload.error?.message ?? "Não foi possível guardar.");
      }
      router.push(`/collections/${payload.data.collectionId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível guardar.");
    } finally {
      setImportingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <form onSubmit={onSearch} className="space-y-3">
        <div className="flex gap-2">
          {TYPES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setType(item.id)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm",
                type === item.id ? "bg-accent text-accent-foreground" : "text-muted-foreground",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="O que você procura?"
            required
          />
          <Button type="submit" disabled={pending}>
            {pending ? "Aguarde" : "Buscar"}
          </Button>
        </div>
      </form>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {hits.length > 0 ? (
        <ul className="divide-y divide-border rounded-xl border border-border">
          {hits.map((hit) => {
            const downloadQuery = [hit.title, hit.artist].filter(Boolean).join(" ");
            return (
              <li key={`${hit.type}-${hit.id}`} className="flex items-center gap-3 p-3">
                <CoverArt src={hit.artworkUrl} alt={hit.album ?? hit.title} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{hit.title}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {[hit.artist, hit.album, hit.year].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <DownloadButton query={downloadQuery} />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={importingId === hit.id}
                    onClick={() => importHit(hit)}
                  >
                    {importingId === hit.id ? "Aguarde" : "Guardar"}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
