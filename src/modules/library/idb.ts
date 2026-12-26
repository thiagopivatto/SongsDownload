import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { ExtractedMetadata } from "@/modules/metadata/extract";

export type LocalLibraryRecord = {
  id: string;
  name: string;
  capabilityMode: "directory" | "files";
  createdAt: string;
  lastScanAt: string | null;
};

export type LocalFileRecord = {
  id: string;
  libraryId: string;
  displayName: string;
  relativePath: string;
  sizeBytes: number;
  contentHash: string | null;
  format: string | null;
  durationMs: number | null;
  metadata: ExtractedMetadata | null;
  missingFields: string[];
  issues: string[];
  updatedAt: string;
};

export type ScanJobRecord = {
  id: string;
  libraryId: string;
  status: "queued" | "running" | "cancelled" | "failed" | "completed";
  progress: number;
  processed: number;
  total: number;
  error: string | null;
  startedAt: string;
  finishedAt: string | null;
};

interface SongsDownloadDb extends DBSchema {
  libraries: {
    key: string;
    value: LocalLibraryRecord;
  };
  files: {
    key: string;
    value: LocalFileRecord;
    indexes: { "by-library": string; "by-hash": string };
  };
  handles: {
    key: string;
    value: { libraryId: string; handle: FileSystemDirectoryHandle };
  };
  fileHandles: {
    key: string;
    value: { fileId: string; handle: FileSystemFileHandle | File };
  };
  jobs: {
    key: string;
    value: ScanJobRecord;
    indexes: { "by-library": string };
  };
}

let dbPromise: Promise<IDBPDatabase<SongsDownloadDb>> | null = null;

export function getLocalDb() {
  if (!dbPromise) {
    dbPromise = openDB<SongsDownloadDb>("songsdownload-local", 1, {
      upgrade(db) {
        db.createObjectStore("libraries", { keyPath: "id" });
        const files = db.createObjectStore("files", { keyPath: "id" });
        files.createIndex("by-library", "libraryId");
        files.createIndex("by-hash", "contentHash");
        db.createObjectStore("handles", { keyPath: "libraryId" });
        db.createObjectStore("fileHandles", { keyPath: "fileId" });
        const jobs = db.createObjectStore("jobs", { keyPath: "id" });
        jobs.createIndex("by-library", "libraryId");
      },
    });
  }
  return dbPromise;
}

export async function saveLibrary(library: LocalLibraryRecord) {
  const db = await getLocalDb();
  await db.put("libraries", library);
}

export async function listLibraries() {
  const db = await getLocalDb();
  return db.getAll("libraries");
}

export async function saveDirectoryHandle(libraryId: string, handle: FileSystemDirectoryHandle) {
  const db = await getLocalDb();
  await db.put("handles", { libraryId, handle });
}

export async function getDirectoryHandle(libraryId: string) {
  const db = await getLocalDb();
  return (await db.get("handles", libraryId))?.handle ?? null;
}

export async function saveFileRecord(file: LocalFileRecord) {
  const db = await getLocalDb();
  await db.put("files", file);
}

export async function saveFileHandle(fileId: string, handle: FileSystemFileHandle | File) {
  const db = await getLocalDb();
  await db.put("fileHandles", { fileId, handle });
}

export async function getFileHandle(fileId: string) {
  const db = await getLocalDb();
  return (await db.get("fileHandles", fileId))?.handle ?? null;
}

export async function listFiles(libraryId?: string) {
  const db = await getLocalDb();
  if (!libraryId) {
    return db.getAll("files");
  }
  return db.getAllFromIndex("files", "by-library", libraryId);
}

export async function saveJob(job: ScanJobRecord) {
  const db = await getLocalDb();
  await db.put("jobs", job);
}

export async function listJobs() {
  const db = await getLocalDb();
  return db.getAll("jobs");
}

export async function clearLibraryFiles(libraryId: string) {
  const db = await getLocalDb();
  const files = await db.getAllFromIndex("files", "by-library", libraryId);
  const tx = db.transaction(["files", "fileHandles"], "readwrite");
  for (const file of files) {
    await tx.objectStore("files").delete(file.id);
    await tx.objectStore("fileHandles").delete(file.id);
  }
  await tx.done;
}
