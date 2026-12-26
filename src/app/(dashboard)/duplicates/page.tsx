import { DuplicatesPanel } from "@/components/library/duplicates-panel";

export default function DuplicatesPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Duplicate Manager</h1>
        <p className="text-sm text-muted-foreground">
          Detection uses file hashes and metadata. SongsDownload never deletes music automatically.
        </p>
      </div>
      <DuplicatesPanel />
    </div>
  );
}
