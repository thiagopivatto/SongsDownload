"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { saveRemoteFilesAsZip, type RemoteAudioFile } from "@/modules/acquisition/browser-download";

type AlbumRef = {
  releaseId: string;
  artist: string;
};

async function resolveQueries(queries: string[]) {
  const files: RemoteAudioFile[] = [];
  for (let index = 0; index < queries.length; index += 25) {
    const chunk = queries.slice(index, index + 25);
    const response = await fetch("/api/v1/acquisition/resolve-batch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ queries: chunk }),
    });
    const payload = await response.json();
    if (!response.ok || !payload.success) {
      throw new Error(payload.error?.message ?? "Não foi possível montar o lote.");
    }
    for (const result of payload.data.results as Array<{ file: RemoteAudioFile | null }>) {
      if (result.file) {
        files.push(result.file);
      }
    }
  }
  return files;
}

async function queriesFromAlbums(albums: AlbumRef[], onProgress: (message: string) => void) {
  const queries: string[] = [];
  for (const [index, album] of albums.entries()) {
    onProgress(`Lendo álbum ${index + 1} de ${albums.length}.`);
    const response = await fetch(`/api/v1/catalog/release?id=${encodeURIComponent(album.releaseId)}`);
    const payload = await response.json();
    if (!response.ok || !payload.success) {
      continue;
    }
    for (const track of payload.data.tracks as Array<{ title: string; artist: string | null }>) {
      queries.push([track.title, track.artist ?? album.artist].filter(Boolean).join(" "));
    }
  }
  return queries;
}

export function BatchDownloadButton({
  files,
  queries,
  albums,
  zipName,
}: {
  files?: RemoteAudioFile[];
  queries?: string[];
  albums?: AlbumRef[];
  zipName: string;
}) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onBatch() {
    setPending(true);
    setMessage("Preparando o lote.");
    try {
      let nextFiles = files ?? [];
      let nextQueries = queries ?? [];
      if (albums?.length) {
        nextQueries = await queriesFromAlbums(albums, setMessage);
      }
      if (nextQueries.length) {
        setMessage(`Procurando arquivos liberados em ${nextQueries.length} músicas.`);
        nextFiles = await resolveQueries(nextQueries);
      }
      if (!nextFiles.length) {
        setMessage("Nenhum arquivo liberado neste lote. Música de gravadora não pode ser baixada aqui.");
        return;
      }
      setMessage(
        nextFiles.length === 1 ? "Baixando 1 arquivo." : `Baixando ${nextFiles.length} arquivos.`,
      );
      await saveRemoteFilesAsZip(nextFiles, zipName, (done, total) => {
        setMessage(`Baixando ${done} de ${total}.`);
      });
      setMessage(
        nextFiles.length === 1
          ? "Lote salvo com 1 arquivo."
          : `Lote salvo com ${nextFiles.length} arquivos.`,
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível baixar o lote.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button type="button" disabled={pending} onClick={onBatch}>
        {pending ? "Aguarde" : "Baixar lote"}
      </Button>
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
    </div>
  );
}
