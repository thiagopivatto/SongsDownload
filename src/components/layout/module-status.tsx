import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function ModuleStatus({
  title,
  summary,
  status,
  nextStep,
}: {
  title: string;
  summary: string;
  status: "available" | "foundation" | "awaiting_credentials";
  nextStep: string;
}) {
  const label =
    status === "available"
      ? "Available"
      : status === "awaiting_credentials"
        ? "Awaiting credentials"
        : "Foundation in place";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <Badge variant={status === "available" ? "success" : "warning"}>{label}</Badge>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Current behavior</CardTitle>
          <CardDescription>{summary}</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">{nextStep}</CardContent>
      </Card>
    </div>
  );
}
