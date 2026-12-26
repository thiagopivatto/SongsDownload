"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { saveRemoteFile } from "@/modules/acquisition/browser-download";

export function SaveFileButton({
  downloadUrl,
  fileName,
}: {
  downloadUrl: string;
  fileName: string;
}) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onSave() {
    setPending(true);
    setMessage(null);
    try {
      await saveRemoteFile({ downloadUrl, fileName });
      setMessage("Arquivo salvo.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível baixar.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <Button type="button" size="sm" disabled={pending} onClick={onSave}>
        {pending ? "Aguarde" : "Baixar"}
      </Button>
      {message ? <p className="max-w-36 text-right text-xs text-muted-foreground">{message}</p> : null}
    </div>
  );
}
