export const instant = false;

import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireSession } from "@/lib/session";

const EXTRA_LINKS = [
  { href: "/import", label: "Importar por link" },
  { href: "/artists", label: "Artistas" },
  { href: "/albums", label: "Álbuns" },
  { href: "/playlists", label: "Playlists" },
  { href: "/metadata", label: "Corrigir dados" },
  { href: "/duplicates", label: "Duplicatas" },
  { href: "/queue", label: "Fila" },
  { href: "/storage", label: "Armazenamento" },
  { href: "/integrations", label: "Integrações" },
  { href: "/settings/browser", label: "Compatibilidade do navegador" },
];

export default async function SettingsPage() {
  const session = await requireSession();

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Configurações</h1>
      <Card>
        <CardHeader>
          <CardTitle>Conta</CardTitle>
          <CardDescription>Conectado como {session.user.email}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>Nome: {session.user.name}</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Mais opções</CardTitle>
          <CardDescription>Ferramentas extras da biblioteca.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2">
          {EXTRA_LINKS.map((item) => (
            <Link key={item.href} href={item.href} className="text-sm text-primary hover:underline">
              {item.label}
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
