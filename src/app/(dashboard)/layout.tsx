import { Suspense } from "react";
import { AppHeader } from "@/components/layout/app-header";
import { requireSession } from "@/lib/session";

export const instant = false;

async function DashboardShell({ children }: { children: React.ReactNode }) {
  const session = await requireSession();

  return (
    <div className="min-h-screen">
      <AppHeader name={session.user.name} email={session.user.email} />
      <main className="mx-auto w-full max-w-3xl overflow-x-hidden p-4">{children}</main>
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-muted-foreground">Carregando...</div>}>
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  );
}
