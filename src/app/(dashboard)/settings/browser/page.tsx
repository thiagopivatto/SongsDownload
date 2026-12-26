import { CapabilityPanel } from "@/components/library/capability-panel";

export default function BrowserSettingsPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Browser capabilities</h1>
        <p className="text-sm text-muted-foreground">
          The app never requests folder access until you choose a directory. Unrelated folders are not scanned.
        </p>
      </div>
      <CapabilityPanel />
    </div>
  );
}
