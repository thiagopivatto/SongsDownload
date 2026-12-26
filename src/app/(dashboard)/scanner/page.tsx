import { ScannerPanel } from "@/components/scanner/scanner-panel";

export default function ScannerPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Pasta</h1>
      <p className="text-sm text-muted-foreground">Escolha a pasta onde estão as músicas que você já tem.</p>
      <ScannerPanel />
    </div>
  );
}
