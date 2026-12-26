export type RemoteAudioFile = {
  downloadUrl: string;
  fileName: string;
};

export function safeDownloadName(name: string) {
  const cleaned = name.replace(/[<>:"/\\|?*\u0000-\u001f]+/g, "_").trim();
  return cleaned.slice(0, 180) || "musica";
}

function triggerBlobDownload(blob: Blob, fileName: string) {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = safeDownloadName(fileName);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

export async function saveRemoteFile(file: RemoteAudioFile) {
  const response = await fetch(file.downloadUrl);
  if (!response.ok) {
    throw new Error("Não foi possível baixar o arquivo.");
  }
  const blob = await response.blob();
  triggerBlobDownload(blob, file.fileName);
}

export async function saveRemoteFilesAsZip(
  files: RemoteAudioFile[],
  zipName: string,
  onProgress?: (done: number, total: number) => void,
) {
  if (!files.length) {
    throw new Error("Nenhum arquivo liberado para baixar.");
  }

  const JSZip = (await import("jszip")).default;
  const zip = new JSZip();
  const usedNames = new Set<string>();

  for (const [index, file] of files.entries()) {
    const response = await fetch(file.downloadUrl);
    if (!response.ok) {
      throw new Error(`Não foi possível baixar ${file.fileName}.`);
    }
    let name = safeDownloadName(file.fileName);
    if (usedNames.has(name)) {
      name = `${index + 1}-${name}`;
    }
    usedNames.add(name);
    zip.file(name, await response.blob());
    onProgress?.(index + 1, files.length);
  }

  const blob = await zip.generateAsync({ type: "blob" });
  triggerBlobDownload(blob, zipName.endsWith(".zip") ? zipName : `${zipName}.zip`);
}
