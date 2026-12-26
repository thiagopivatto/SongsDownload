"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { filesFromInput, pickDirectory, walkDirectory } from "@/modules/library/filesystem";
import { saveDirectoryHandle, saveLibrary } from "@/modules/library/idb";
import { scanDiscoveredFiles } from "@/modules/scanner/scan";

function subscribe() {
  return () => undefined;
}

function directoryPickerAvailable() {
  return "showDirectoryPicker" in window;
}

export function ScannerPanel() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [status, setStatus] = useState("Nenhuma pasta escolhida.");
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const directorySupported = useSyncExternalStore(subscribe, directoryPickerAvailable, () => false);

  async function runScan(libraryName: string, files: Awaited<ReturnType<typeof walkDirectory>>, mode: "directory" | "files") {
    const library = {
      id: crypto.randomUUID(),
      name: libraryName,
      capabilityMode: mode,
      createdAt: new Date().toISOString(),
      lastScanAt: null,
    };
    await saveLibrary(library);
    abortRef.current = new AbortController();
    setError(null);
    setStatus(`Lendo ${files.length} arquivos.`);
    const result = await scanDiscoveredFiles({
      library,
      files,
      signal: abortRef.current.signal,
      onProgress: (update) => {
        setProgress(`${update.processed}/${update.total} · ${update.currentPath}`);
      },
    });
    setStatus(`Pronto. ${result.files.length} músicas encontradas.`);
    setProgress(null);
  }

  async function chooseDirectory() {
    try {
      const handle = await pickDirectory();
      const libraryIdHint = handle.name;
      const files = await walkDirectory(handle);
      const library = {
        id: crypto.randomUUID(),
        name: libraryIdHint,
        capabilityMode: "directory" as const,
        createdAt: new Date().toISOString(),
        lastScanAt: null,
      };
      await saveLibrary(library);
      await saveDirectoryHandle(library.id, handle);
      abortRef.current = new AbortController();
      setStatus(`Lendo ${files.length} arquivos em ${handle.name}.`);
      const result = await scanDiscoveredFiles({
        library,
        files,
        signal: abortRef.current.signal,
        onProgress: (update) => setProgress(`${update.processed}/${update.total} · ${update.currentPath}`),
      });
      setStatus(`Pronto. ${result.files.length} músicas em ${handle.name}.`);
      setProgress(null);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setStatus("Leitura cancelada.");
        return;
      }
      setError(err instanceof Error ? err.message : "Não foi possível ler a pasta.");
    }
  }

  async function onFilesSelected(fileList: FileList | null) {
    if (!fileList?.length) return;
    try {
      await runScan("Selected files", filesFromInput(fileList), "files");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível ler os arquivos.");
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-3 pt-6">
          <div className="flex flex-wrap gap-2">
            {directorySupported ? (
              <Button type="button" onClick={chooseDirectory}>
                Escolher pasta
              </Button>
            ) : (
              <Button type="button" onClick={() => fileInputRef.current?.click()}>
                Escolher pasta
              </Button>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            multiple
            webkitdirectory=""
            onChange={(event) => onFilesSelected(event.target.files)}
          />
          <p className="text-sm text-muted-foreground">{status}</p>
          {progress ? <p className="text-sm">{progress}</p> : null}
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          {status.startsWith("Pronto") ? (
            <Link href="/library" className="text-sm text-primary hover:underline">
              Ver músicas da pasta
            </Link>
          ) : null}
          {!directorySupported ? (
            <p className="text-sm text-muted-foreground">Neste navegador, a pasta é lida sem alterar os arquivos.</p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
