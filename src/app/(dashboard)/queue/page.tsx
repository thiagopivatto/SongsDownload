export const instant = false;

import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { LocalJobsPanel } from "@/components/library/local-jobs-panel";

export default async function QueuePage() {
  const session = await requireSession();
  const jobs = await prisma.processingJob.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Processing Queue</h1>
        <p className="text-sm text-muted-foreground">
          Local scan jobs are stored in this browser. Server jobs appear after cloud-coordinated work is recorded.
        </p>
      </div>
      <LocalJobsPanel />
      {jobs.length ? (
        <ul className="space-y-2">
          {jobs.map((job) => (
            <li key={job.id} className="rounded-lg border border-border p-4 text-sm">
              {job.type} · {job.status} · {Math.round(job.progress * 100)}%
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
