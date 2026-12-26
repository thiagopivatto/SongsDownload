import { prisma } from "@/lib/prisma";

export async function getDashboardMetrics(userId: string) {
  const [
    tracks,
    artists,
    albums,
    playlists,
    collections,
    libraries,
    scanJobs,
    processingJobs,
    localFiles,
  ] = await Promise.all([
    prisma.track.count({ where: { userId, deletedAt: null } }),
    prisma.artist.count({ where: { userId, deletedAt: null } }),
    prisma.album.count({ where: { userId, deletedAt: null } }),
    prisma.playlist.count({ where: { userId, deletedAt: null } }),
    prisma.collection.count({ where: { userId } }),
    prisma.localLibrary.count({ where: { userId } }),
    prisma.scanJob.count({ where: { userId } }),
    prisma.processingJob.count({ where: { userId, status: { in: ["queued", "running"] } } }),
    prisma.localFile.findMany({
      where: { library: { userId } },
      select: { sizeBytes: true, format: true },
    }),
  ]);

  const totalBytes = localFiles.reduce((sum, file) => sum + Number(file.sizeBytes ?? 0), 0);
  const formats = [...new Set(localFiles.map((file) => file.format).filter(Boolean))];

  return {
    tracks,
    artists,
    albums,
    playlists,
    collections,
    libraries,
    scanJobs,
    activeJobs: processingJobs,
    localFiles: localFiles.length,
    totalBytes,
    formats,
  };
}
