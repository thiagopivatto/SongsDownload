"use client";

import { useEffect, useState } from "react";
import JSZip from "jszip";
import { Button } from "@/components/ui/button";
import { getDirectoryHandle, getFileHandle, listFiles, listLibraries, type LocalFileRecord } from "@/modules/library/idb";
import { buildOrganizedRelativePath, collisionSafePath } from "@/modules/organizer/paths";
import { writeFileToDirectory } from "@/modules/library/filesystem";
import { buildM3u8 } from "@/modules/playlists/m3u";
import { extensionOf } from "@/modules/library/audio-formats";

export function OrganizerPanel() {
  const [files, setFiles] = useState<LocalFileRecord[]>([]);
  const [preview, setPreview] = useState<Array<{ from: string; to: string }>>([]);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    listFiles().then(setFiles);
  }, []);

  function buildPreview() {
    const used = new Set<string>();
    setPreview(
      files.map((file) => ({
        from: file.relativePath,
        to: collisionSafePath(
          buildOrganizedRelativePath({
            artist: file.metadata?.artist,
            albumArtist: file.metadata?.albumArtist,
            album: file.metadata?.album,
            year: file.metadata?.year,
            title: file.metadata?.title || file.displayName,
            trackNumber: file.metadata?.trackNumber,
            discNumber: file.metadata?.discNumber,
            extension: extensionOf(file.displayName) || ".bin",
            compilation: (file.metadata?.albumArtist ?? "").toLowerCase() === "various artists",
          }),
          used,
        ),
      })),
    );
  }

  async function execute() {
    if (!preview.length) {
      buildPreview();
      return;
    }
    const libraries = await listLibraries();
    const library = libraries[0];
    const directory = library ? await getDirectoryHandle(library.id) : null;
    if (directory) {
      for (const item of preview) {
        const file = files.find((row) => row.relativePath === item.from);
        if (!file) continue;
        const handle = await getFileHandle(file.id);
        if (!handle) continue;
        const blob = handle instanceof File ? handle : await handle.getFile();
        await writeFileToDirectory(directory, item.to, blob);
      }
      const playlist = buildM3u8(
        preview.map((item) => ({
          path: item.to.replace(/^Music\//, "../Music/"),
          title: item.to.split("/").pop(),
        })),
      );
      await writeFileToDirectory(directory, "Playlists/Library.m3u8", playlist);
      setStatus("Copied files into the organized structure. Originals were left in place.");
      return;
    }

    const zip = new JSZip();
    for (const item of preview) {
      const file = files.find((row) => row.relativePath === item.from);
      if (!file) continue;
      const handle = await getFileHandle(file.id);
      if (!handle) continue;
      const blob = handle instanceof File ? handle : await handle.getFile();
      zip.file(item.to, blob);
    }
    zip.file(
      "Playlists/Library.m3u8",
      buildM3u8(preview.map((item) => ({ path: item.to, title: item.to.split("/").pop() }))),
    );
    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "songsdownload-organized.zip";
    link.click();
    URL.revokeObjectURL(url);
    setStatus("This browser cannot write folders in place, so an organization ZIP was downloaded.");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={buildPreview} disabled={!files.length}>
          Preview organization
        </Button>
        <Button type="button" onClick={execute} disabled={!files.length}>
          Execute organization
        </Button>
      </div>
      {status ? <p className="text-sm text-muted-foreground">{status}</p> : null}
      <ul className="space-y-2 text-sm">
        {preview.slice(0, 100).map((item) => (
          <li key={`${item.from}-${item.to}`} className="rounded-md border border-border p-3">
            {item.from} → {item.to}
          </li>
        ))}
      </ul>
    </div>
  );
}
