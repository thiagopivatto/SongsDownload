"use client";

import { useEffect, useState } from "react";
import { listJobs, type ScanJobRecord } from "@/modules/library/idb";

export function LocalJobsPanel() {
  const [jobs, setJobs] = useState<ScanJobRecord[]>([]);

  useEffect(() => {
    listJobs().then(setJobs);
  }, []);

  if (!jobs.length) {
    return <p className="text-sm text-muted-foreground">No local scan jobs yet.</p>;
  }

  return (
    <ul className="space-y-2">
      {jobs.map((job) => (
        <li key={job.id} className="rounded-lg border border-border p-4 text-sm">
          Scan · {job.status} · {job.processed}/{job.total}
          {job.error ? ` · ${job.error}` : ""}
        </li>
      ))}
    </ul>
  );
}
