"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { listFiles, type LocalFileRecord } from "@/modules/library/idb";

export function LibraryTable() {
  const [files, setFiles] = useState<LocalFileRecord[]>([]);
  const [query, setQuery] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    listFiles()
      .then((rows) => {
        setFiles(rows);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, []);

  const visible = useMemo(() => {
    const needle = query.toLowerCase();
    return files.filter((file) =>
      `${file.displayName} ${file.metadata?.title ?? ""} ${file.metadata?.artist ?? ""} ${file.relativePath}`
        .toLowerCase()
        .includes(needle),
    );
  }, [files, query]);

  if (!loaded) {
    return <p className="text-sm text-muted-foreground">Carregando...</p>;
  }

  if (!files.length) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhuma música da pasta ainda.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filtrar músicas da pasta" />
      <p className="text-sm text-muted-foreground">
        {visible.length} de {files.length} músicas. Os caminhos ficam neste navegador.
      </p>
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-muted/40 text-muted-foreground">
            <tr>
              <th className="px-3 py-2">Arquivo</th>
              <th className="px-3 py-2">Título</th>
              <th className="px-3 py-2">Artista</th>
              <th className="px-3 py-2">Álbum</th>
              <th className="px-3 py-2">Formato</th>
              <th className="px-3 py-2">Faltando</th>
            </tr>
          </thead>
          <tbody>
            {visible.slice(0, 500).map((file) => (
              <tr key={file.id} className="border-t border-border">
                <td className="px-3 py-2">{file.relativePath}</td>
                <td className="px-3 py-2">{file.metadata?.title ?? "—"}</td>
                <td className="px-3 py-2">{file.metadata?.artist ?? "—"}</td>
                <td className="px-3 py-2">{file.metadata?.album ?? "—"}</td>
                <td className="px-3 py-2">
                  {file.format ?? "—"}
                  {file.metadata?.lossless ? " · lossless" : ""}
                </td>
                <td className="px-3 py-2">
                  {file.missingFields.length ? (
                    <Badge variant="warning">{file.missingFields.join(", ")}</Badge>
                  ) : (
                    <Badge variant="success">ok</Badge>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
