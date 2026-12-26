"use client";

import { useEffect, useState } from "react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { listFiles, listLibraries } from "@/modules/library/idb";

export function DashboardLocalMetrics() {
  const [metrics, setMetrics] = useState({
    files: 0,
    libraries: 0,
    missing: 0,
    bytes: 0,
  });

  useEffect(() => {
    Promise.all([listFiles(), listLibraries()]).then(([files, libraries]) => {
      setMetrics({
        files: files.length,
        libraries: libraries.length,
        missing: files.filter((file) => file.missingFields.length > 0).length,
        bytes: files.reduce((sum, file) => sum + file.sizeBytes, 0),
      });
    });
  }, []);

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Card>
        <CardHeader>
          <CardDescription>Arquivos neste navegador</CardDescription>
          <CardTitle className="text-3xl">{metrics.files}</CardTitle>
        </CardHeader>
      </Card>
      <Card>
        <CardHeader>
          <CardDescription>Pastas locais</CardDescription>
          <CardTitle className="text-3xl">{metrics.libraries}</CardTitle>
        </CardHeader>
      </Card>
      <Card>
        <CardHeader>
          <CardDescription>Arquivos sem dados completos</CardDescription>
          <CardTitle className="text-3xl">{metrics.missing}</CardTitle>
        </CardHeader>
      </Card>
      <Card>
        <CardHeader>
          <CardDescription>Tamanho indexado</CardDescription>
          <CardTitle className="text-3xl">{(metrics.bytes / (1024 * 1024)).toFixed(1)} MB</CardTitle>
        </CardHeader>
      </Card>
    </div>
  );
}
