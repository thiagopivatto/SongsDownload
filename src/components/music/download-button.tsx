"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { saveRemoteFile } from "@/modules/acquisition/browser-download";

export function DownloadButton({ query }: { query: string }) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onDownload() {
    setPending(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/v1/acquisition/resolve?q=${encodeURIComponent(query)}`);
      const payload = await response.json();
      if (!response.ok || !payload.success) {
        throw new Error(payload.error?.message ?? "Não foi possível procurar o arquivo.");
      }
      const file = payload.data.files[0] as { downloadUrl: string; fileName: string } | undefined;
      if (!file) {
        setMessage("Não disponível para download.");
        return;
      }
      await saveRemoteFile(file);
      setMessage("Arquivo salvo.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível baixar.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <Button type="button" size="sm" disabled={pending} onClick={onDownload}>
        {pending ? "Aguarde" : "Baixar"}
      </Button>
      {message ? <p className="max-w-36 text-right text-xs text-muted-foreground">{message}</p> : null}
    </div>
  );
}
