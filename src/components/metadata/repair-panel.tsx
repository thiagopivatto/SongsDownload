"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getDirectoryHandle, getFileHandle, listFiles, listLibraries, saveFileRecord, type LocalFileRecord } from "@/modules/library/idb";
import { applyMetadataPatch } from "@/modules/metadata/write";
import { scoreMatchConfidence } from "@/modules/metadata/confidence";
import { writeFileToDirectory } from "@/modules/library/filesystem";

type Suggestion = {
  file: LocalFileRecord;
  proposedTitle: string | null;
  proposedArtist: string | null;
  proposedAlbum: string | null;
  score: number;
  label: string;
};

export function RepairPanel() {
  const [files, setFiles] = useState<LocalFileRecord[]>([]);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    listFiles().then(setFiles);
  }, []);

  async function buildSuggestions() {
    setStatus("Searching MusicBrainz for incomplete files...");
    const incomplete = files.filter((file) => file.missingFields.length > 0).slice(0, 10);
    const next: Suggestion[] = [];
    for (const file of incomplete) {
      const query = [file.metadata?.artist, file.metadata?.title || file.displayName].filter(Boolean).join(" ");
      const response = await fetch(`/api/v1/search?q=${encodeURIComponent(query)}&type=recording`);
      const payload = await response.json();
      const hit = payload.data?.hits?.[0];
      if (!hit) continue;
      const confidence = scoreMatchConfidence({
        titleMatch: Boolean(file.metadata?.title && hit.title),
        artistMatch: Boolean(file.metadata?.artist && hit.artist),
        albumMatch: Boolean(file.metadata?.album && hit.album),
        isrcExact: Boolean(file.metadata?.isrc && hit.isrc && file.metadata.isrc === hit.isrc),
      });
      next.push({
        file,
        proposedTitle: hit.title ?? null,
        proposedArtist: hit.artist ?? null,
        proposedAlbum: hit.album ?? null,
        score: confidence.score,
        label: confidence.label,
      });
    }
    setSuggestions(next);
    setStatus(next.length ? "Review suggestions before applying." : "No suggestions found for the first incomplete files.");
  }

  async function applySuggestion(suggestion: Suggestion) {
    const handle = await getFileHandle(suggestion.file.id);
    if (!handle) {
      setStatus("The original file handle is no longer available. Re-scan the folder.");
      return;
    }
    const blob = handle instanceof File ? handle : await handle.getFile();
    const updated = await applyMetadataPatch(blob, {
      title: suggestion.proposedTitle ?? undefined,
      artist: suggestion.proposedArtist ?? undefined,
      album: suggestion.proposedAlbum ?? undefined,
    });
    const libraries = await listLibraries();
    const library = libraries.find((item) => item.id === suggestion.file.libraryId);
    const directory = library ? await getDirectoryHandle(library.id) : null;
    if (directory && suggestion.file.relativePath) {
      await writeFileToDirectory(directory, suggestion.file.relativePath, updated);
      setStatus(`Wrote metadata to ${suggestion.file.relativePath}.`);
    } else {
      const url = URL.createObjectURL(updated);
      const link = document.createElement("a");
      link.href = url;
      link.download = suggestion.file.displayName;
      link.click();
      URL.revokeObjectURL(url);
      setStatus("This browser cannot write in place, so the updated file was downloaded.");
    }
    await saveFileRecord({
      ...suggestion.file,
      metadata: suggestion.file.metadata
        ? {
            ...suggestion.file.metadata,
            title: suggestion.proposedTitle,
            artist: suggestion.proposedArtist,
            album: suggestion.proposedAlbum,
          }
        : suggestion.file.metadata,
      missingFields: suggestion.file.missingFields.filter(
        (field) => !["title", "artist", "album"].includes(field),
      ),
    });
  }

  return (
    <div className="space-y-4">
      <Button type="button" onClick={buildSuggestions} disabled={!files.length}>
        Suggest corrections
      </Button>
      {status ? <p className="text-sm text-muted-foreground">{status}</p> : null}
      <div className="space-y-3">
        {suggestions.map((suggestion) => (
          <div key={suggestion.file.id} className="rounded-lg border border-border p-4">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-medium">{suggestion.file.displayName}</p>
              <Badge variant={suggestion.score >= 0.9 ? "success" : "warning"}>{suggestion.label}</Badge>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Current: {suggestion.file.metadata?.artist ?? "missing artist"} — {suggestion.file.metadata?.title ?? "missing title"}
            </p>
            <p className="text-sm">
              Proposed: {suggestion.proposedArtist ?? "—"} — {suggestion.proposedTitle ?? "—"} · {suggestion.proposedAlbum ?? "—"}
            </p>
            <Button className="mt-3" type="button" onClick={() => applySuggestion(suggestion)}>
              Apply approved change
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
