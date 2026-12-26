import { extensionOf, isAudioFileName } from "@/modules/library/audio-formats";
import { hashFilePrefix } from "@/modules/library/hash";
import {
  clearLibraryFiles,
  saveFileHandle,
  saveFileRecord,
  saveJob,
  saveLibrary,
  type LocalFileRecord,
  type LocalLibraryRecord,
  type ScanJobRecord,
} from "@/modules/library/idb";
import type { DiscoveredFile } from "@/modules/library/filesystem";
import { extractMetadataFromBlob, missingLocalFields } from "@/modules/metadata/extract";

export type ScanProgress = {
  processed: number;
  total: number;
  currentPath: string;
};

async function mapPool<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>,
  signal?: AbortSignal,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;

  async function run() {
    while (next < items.length) {
      if (signal?.aborted) {
        throw new DOMException("Scan cancelled", "AbortError");
      }
      const index = next;
      next += 1;
      results[index] = await worker(items[index], index);
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => run()));
  return results;
}

export async function scanDiscoveredFiles(options: {
  library: LocalLibraryRecord;
  files: DiscoveredFile[];
  signal?: AbortSignal;
  onProgress?: (progress: ScanProgress) => void;
}): Promise<{ job: ScanJobRecord; files: LocalFileRecord[] }> {
  const job: ScanJobRecord = {
    id: crypto.randomUUID(),
    libraryId: options.library.id,
    status: "running",
    progress: 0,
    processed: 0,
    total: options.files.length,
    error: null,
    startedAt: new Date().toISOString(),
    finishedAt: null,
  };
  await saveLibrary({ ...options.library, lastScanAt: job.startedAt });
  await saveJob(job);
  await clearLibraryFiles(options.library.id);

  const audioFiles = options.files.filter((item) => isAudioFileName(item.file.name));
  job.total = audioFiles.length;
  await saveJob(job);

  try {
    const records = await mapPool(
      audioFiles,
      2,
      async (item) => {
        const issues: string[] = [];
        let metadata = null;
        try {
          metadata = await extractMetadataFromBlob(item.file);
        } catch {
          issues.push("unreadable_or_corrupt");
        }
        let contentHash: string | null = null;
        try {
          contentHash = await hashFilePrefix(item.file);
        } catch {
          issues.push("hash_failed");
        }
        const missingFields = metadata ? missingLocalFields(metadata) : ["unreadable"];
        const record: LocalFileRecord = {
          id: crypto.randomUUID(),
          libraryId: options.library.id,
          displayName: item.file.name,
          relativePath: item.relativePath,
          sizeBytes: item.file.size,
          contentHash,
          format: metadata?.container ?? extensionOf(item.file.name).replace(".", "") ?? null,
          durationMs: metadata?.durationMs ?? null,
          metadata,
          missingFields,
          issues,
          updatedAt: new Date().toISOString(),
        };
        await saveFileRecord(record);
        await saveFileHandle(record.id, item.handle ?? item.file);
        job.processed += 1;
        job.progress = job.total ? job.processed / job.total : 1;
        await saveJob(job);
        options.onProgress?.({
          processed: job.processed,
          total: job.total,
          currentPath: item.relativePath,
        });
        return record;
      },
      options.signal,
    );

    job.status = "completed";
    job.finishedAt = new Date().toISOString();
    job.progress = 1;
    await saveJob(job);
    await saveLibrary({ ...options.library, lastScanAt: job.finishedAt });
    return { job, files: records };
  } catch (error) {
    job.status = options.signal?.aborted ? "cancelled" : "failed";
    job.error = error instanceof Error ? error.message : "Scan failed";
    job.finishedAt = new Date().toISOString();
    await saveJob(job);
    throw error;
  }
}
