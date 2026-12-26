import { isAudioFileName, isPlaylistFileName } from "@/modules/library/audio-formats";

export type DiscoveredFile = {
  file: File;
  relativePath: string;
  handle?: FileSystemFileHandle;
};

export async function pickDirectory(): Promise<FileSystemDirectoryHandle> {
  if (!window.showDirectoryPicker) {
    throw new Error("This browser does not support directory picking.");
  }
  return window.showDirectoryPicker({ mode: "readwrite" });
}

export async function ensureReadPermission(handle: FileSystemDirectoryHandle): Promise<boolean> {
  if (!handle.queryPermission) {
    return true;
  }
  const current = await handle.queryPermission({ mode: "read" });
  if (current === "granted") {
    return true;
  }
  if (!handle.requestPermission) {
    return false;
  }
  return (await handle.requestPermission({ mode: "read" })) === "granted";
}

export async function walkDirectory(
  directory: FileSystemDirectoryHandle,
  prefix = "",
  found: DiscoveredFile[] = [],
  signal?: AbortSignal,
): Promise<DiscoveredFile[]> {
  for await (const [name, handle] of directory.entries()) {
    if (signal?.aborted) {
      throw new DOMException("Scan cancelled", "AbortError");
    }
    const relativePath = prefix ? `${prefix}/${name}` : name;
    if (handle.kind === "directory") {
      await walkDirectory(handle as FileSystemDirectoryHandle, relativePath, found, signal);
      continue;
    }
    const fileHandle = handle as FileSystemFileHandle;
    const file = await fileHandle.getFile();
    if (isAudioFileName(file.name) || isPlaylistFileName(file.name)) {
      found.push({ file, relativePath, handle: fileHandle });
    }
  }
  return found;
}

export function filesFromInput(fileList: FileList | File[]): DiscoveredFile[] {
  return [...fileList]
    .filter((file) => isAudioFileName(file.name) || isPlaylistFileName(file.name))
    .map((file) => ({
      file,
      relativePath: file.webkitRelativePath || file.name,
    }));
}

export async function writeFileToDirectory(
  root: FileSystemDirectoryHandle,
  relativePath: string,
  data: Blob | string,
) {
  const parts = relativePath.split("/").filter(Boolean);
  const fileName = parts.pop();
  if (!fileName) {
    throw new Error("Invalid destination path.");
  }
  let current = root;
  for (const part of parts) {
    current = await current.getDirectoryHandle(part, { create: true });
  }
  const fileHandle = await current.getFileHandle(fileName, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(data);
  await writable.close();
}
