import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function StoragePage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Storage</h1>
      <Card>
        <CardHeader>
          <CardTitle>Local-first storage</CardTitle>
          <CardDescription>
            Music files remain on local disks, external drives, or NAS folders the browser can already open. Ordinary
            browser JavaScript cannot speak SMB directly.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>Directory grants are stored in IndexedDB on this browser.</p>
          <p>
            Review capabilities on the{" "}
            <Link href="/settings/browser" className="text-primary hover:underline">
              browser compatibility screen
            </Link>
            .
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
