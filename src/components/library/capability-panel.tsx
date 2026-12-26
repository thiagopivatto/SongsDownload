"use client";

import { useSyncExternalStore } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type Capabilities = {
  directoryPicker: boolean;
  filePicker: boolean;
  indexedDb: boolean;
  workers: boolean;
  webAssembly: boolean;
  webAudio: boolean;
  webGpu: boolean;
  opfs: boolean;
};

function detectCapabilities(): Capabilities {
  return {
    directoryPicker: "showDirectoryPicker" in window,
    filePicker: "showOpenFilePicker" in window,
    indexedDb: "indexedDB" in window,
    workers: "Worker" in window,
    webAssembly: "WebAssembly" in window,
    webAudio: "AudioContext" in window || "webkitAudioContext" in window,
    webGpu: "gpu" in navigator,
    opfs: Boolean(navigator.storage?.getDirectory),
  };
}

function subscribe() {
  return () => undefined;
}

export function CapabilityPanel() {
  const capabilities = useSyncExternalStore(subscribe, detectCapabilities, () => null);

  if (!capabilities) {
    return <p className="text-sm text-muted-foreground">Detecting browser capabilities...</p>;
  }

  const rows = [
    ["Directory picker and in-place writes", capabilities.directoryPicker],
    ["File picker", capabilities.filePicker],
    ["IndexedDB", capabilities.indexedDb],
    ["Web Workers", capabilities.workers],
    ["WebAssembly", capabilities.webAssembly],
    ["Web Audio", capabilities.webAudio],
    ["WebGPU", capabilities.webGpu],
    ["Origin private file system", capabilities.opfs],
  ] as const;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Detected capabilities</CardTitle>
        <CardDescription>
          SongsDownload uses capability detection. If directory writing is unavailable, scans stay read-only and organization
          uses downloadable packages.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {rows.map(([label, enabled]) => (
          <div key={label} className="flex items-center justify-between gap-3 text-sm">
            <span>{label}</span>
            <Badge variant={enabled ? "success" : "warning"}>{enabled ? "Available" : "Fallback required"}</Badge>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
