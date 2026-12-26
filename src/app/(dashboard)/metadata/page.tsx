import { RepairPanel } from "@/components/metadata/repair-panel";

export default function MetadataPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Metadata Repair</h1>
        <p className="text-sm text-muted-foreground">
          Suggestions come from MusicBrainz and stay previewable. Ambiguous matches are not applied automatically.
        </p>
      </div>
      <RepairPanel />
    </div>
  );
}
