import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getProviderRegistry } from "@/modules/providers/registry";

export default function IntegrationsPage() {
  const providers = getProviderRegistry();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Integrations</h1>
        <p className="text-sm text-muted-foreground">
          Provider secrets stay on the server. Unconfigured commercial APIs stay disabled instead of returning mock catalogs.
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {providers.map((provider) => (
          <Card key={provider.id}>
            <CardHeader>
              <div className="flex items-center justify-between gap-3">
                <CardTitle>{provider.name}</CardTitle>
                <Badge variant={provider.configured ? "success" : "warning"}>
                  {provider.configured ? "Configured" : "Awaiting credentials"}
                </Badge>
              </div>
              <CardDescription>{provider.notes}</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Audio download: {provider.audioDownload ? "conditional, license-checked" : "not available"}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
