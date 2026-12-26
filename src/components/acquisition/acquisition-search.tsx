"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BatchDownloadButton } from "@/components/music/batch-download-button";
import { CoverArt } from "@/components/music/cover-art";
import { SaveFileButton } from "@/components/music/save-file-button";
import type { NormalizedSearchHit } from "@/modules/providers/musicbrainz";
import { cn } from "@/lib/utils";

type DownloadResult = {
  id: string;
  title: string;
  artist: string | null;
  downloadUrl?: string | null;
  fileName?: string | null;
  artworkUrl?: string | null;
};

const TYPES = [
  { id: "recording", label: "Músicas" },
  { id: "release", label: "Álbuns" },
  { id: "artist", label: "Artistas" },
] as const;

async function fetchDownloadable(value: string) {
  const response = await fetch(`/api/v1/acquisition/search?q=${encodeURIComponent(value)}`);
  const payload = await response.json();
  if (!response.ok || !payload.success) {
    throw new Error(payload.error?.message ?? "A busca de arquivos falhou.");
  }
  return payload.data.sources.flatMap((source: { results: DownloadResult[] }) => source.results) as DownloadResult[];
}

async function fetchCatalog(value: string, type: (typeof TYPES)[number]["id"]) {
  const params = new URLSearchParams({ q: value, type });
  const response = await fetch(`/api/v1/search?${params.toString()}`);
  const payload = await response.json();
  if (!response.ok || !payload.success) {
    throw new Error(payload.error?.message ?? "A busca no catálogo falhou.");
  }
  return payload.data.hits as NormalizedSearchHit[];
}

export function AcquisitionSearch({ initialQuery = "" }: { initialQuery?: string }) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [type, setType] = useState<(typeof TYPES)[number]["id"]>("recording");
  const [downloads, setDownloads] = useState<DownloadResult[]>([]);
  const [hits, setHits] = useState<NormalizedSearchHit[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(Boolean(initialQuery));
  const [searched, setSearched] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);

  async function loadMissingCovers(results: NormalizedSearchHit[]) {
    for (const hit of results.slice(0, 6)) {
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

  async function runSearch(value: string, searchType: (typeof TYPES)[number]["id"]) {
    const [downloadOutcome, catalogOutcome] = await Promise.allSettled([
      fetchDownloadable(value),
      fetchCatalog(value, searchType),
    ]);

    const nextDownloads = downloadOutcome.status === "fulfilled" ? downloadOutcome.value : [];
    const nextHits = catalogOutcome.status === "fulfilled" ? catalogOutcome.value : [];
    setDownloads(nextDownloads);
    setHits(nextHits);
    setSearched(true);

    if (downloadOutcome.status === "rejected" && catalogOutcome.status === "rejected") {
      throw downloadOutcome.reason instanceof Error
        ? downloadOutcome.reason
        : new Error("A busca falhou.");
    }
    if (catalogOutcome.status === "rejected") {
      setError(
        catalogOutcome.reason instanceof Error
          ? catalogOutcome.reason.message
          : "O catálogo está ocupado. Espere alguns segundos e busque de novo.",
      );
    } else {
      setError(null);
    }
    if (nextHits.length) {
      void loadMissingCovers(nextHits);
    }
  }

  useEffect(() => {
    if (!initialQuery) {
      return;
    }
    let cancelled = false;
    Promise.allSettled([fetchDownloadable(initialQuery), fetchCatalog(initialQuery, "recording")])
      .then(([downloadOutcome, catalogOutcome]) => {
        if (cancelled) return;
        const nextDownloads = downloadOutcome.status === "fulfilled" ? downloadOutcome.value : [];
        const nextHits = catalogOutcome.status === "fulfilled" ? catalogOutcome.value : [];
        setDownloads(nextDownloads);
        setHits(nextHits);
        setSearched(true);
        if (downloadOutcome.status === "rejected" && catalogOutcome.status === "rejected") {
          setError("A busca falhou.");
        } else if (catalogOutcome.status === "rejected") {
          setError(
            catalogOutcome.reason instanceof Error
              ? catalogOutcome.reason.message
              : "O catálogo está ocupado. Espere alguns segundos e busque de novo.",
          );
        } else {
          setError(null);
        }
        if (nextHits.length) {
          void loadMissingCovers(nextHits);
        }
      })
      .finally(() => {
        if (!cancelled) setPending(false);
      });
    return () => {
      cancelled = true;
    };
  }, [initialQuery]);

  async function onSearch(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await runSearch(query, type);
    } catch (err) {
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
              onClick={() => {
                setType(item.id);
                if (query.trim() && searched) {
                  setPending(true);
                  void runSearch(query, item.id)
                    .catch((err: unknown) => {
                      setError(err instanceof Error ? err.message : "A busca falhou.");
                    })
                    .finally(() => setPending(false));
                }
              }}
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
            placeholder="Música, artista ou álbum"
            required
          />
          <Button type="submit" disabled={pending}>
            {pending ? "Aguarde" : "Buscar"}
          </Button>
        </div>
      </form>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      {searched ? (
        <section className="space-y-2">
          <h2 className="text-sm font-medium">Arquivos para baixar</h2>
          {downloads.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhum arquivo liberado para esta busca. Música de gravadora não pode ser baixada aqui. Se o
              arquivo já está no computador, use{" "}
              <Link href="/scanner" className="text-primary hover:underline">
                Pasta
              </Link>
              .
            </p>
          ) : (
            <div className="space-y-3">
              <BatchDownloadButton
                files={downloads
                  .filter((result) => result.downloadUrl && result.fileName)
                  .map((result) => ({
                    downloadUrl: result.downloadUrl as string,
                    fileName: result.fileName as string,
                  }))}
                zipName={`${query || "musicas"}.zip`}
              />
              <ul className="divide-y divide-border rounded-xl border border-border">
                {downloads.map((result) => (
                  <li key={`${result.id}-${result.fileName ?? ""}`} className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
                    <CoverArt src={result.artworkUrl} alt={result.title} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{result.title}</p>
                      <p className="truncate text-sm text-muted-foreground">{result.artist ?? "Artista desconhecido"}</p>
                    </div>
                    {result.downloadUrl && result.fileName ? (
                      <SaveFileButton downloadUrl={result.downloadUrl} fileName={result.fileName} />
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      ) : null}

      {hits.length > 0 ? (
        <section className="space-y-2">
          <h2 className="text-sm font-medium">Catálogo</h2>
          <p className="text-sm text-muted-foreground">
            A capa identifica o resultado. Guardar salva a lista. O download fica na seção acima.
          </p>
          <ul className="divide-y divide-border rounded-xl border border-border">
            {hits.map((hit) => (
              <li key={`${hit.type}-${hit.id}`} className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
                <CoverArt src={hit.artworkUrl} alt={hit.album ?? hit.title} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{hit.title}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {[hit.artist, hit.album, hit.year].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={importingId === hit.id}
                  onClick={() => importHit(hit)}
                >
                  {importingId === hit.id ? "Aguarde" : hit.type === "artist" ? "Ver álbuns" : "Guardar"}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
