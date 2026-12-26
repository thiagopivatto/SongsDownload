"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ImportForm({ initialValue = "" }: { initialValue?: string }) {
  const router = useRouter();
  const [input, setInput] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [detected, setDetected] = useState<string | null>(null);

  async function detect() {
    setError(null);
    const response = await fetch(`/api/v1/import?input=${encodeURIComponent(input)}`);
    const payload = await response.json();
    if (!response.ok || !payload.success) {
      setDetected(null);
      setError(payload.error?.message ?? "Não foi possível ler esse link.");
      return;
    }
    setDetected(`${payload.data.provider} · ${payload.data.type} · ${payload.data.id}`);
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/v1/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) {
        throw new Error(payload.error?.message ?? "Não foi possível importar.");
      }
      router.push(`/collections/${payload.data.collectionId}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível importar.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="import-input">Link do catálogo</Label>
        <Input
          id="import-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="https://musicbrainz.org/release/..."
          required
        />
      </div>
      {detected ? <p className="text-sm text-muted-foreground">Encontrado: {detected}</p> : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={detect} disabled={!input || pending}>
          Identificar
        </Button>
        <Button type="submit" disabled={!input || pending}>
          {pending ? "Importando..." : "Importar"}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        Importar salva o catálogo. O download do áudio só acontece quando existe uma fonte autorizada.
      </p>
    </form>
  );
}
