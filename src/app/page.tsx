import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { APP_DESCRIPTION, APP_NAME } from "@/config/app";
import { getSession } from "@/lib/session";

async function HomeActions() {
  const session = await getSession();
  if (session) {
    return (
      <Button asChild>
        <Link href="/downloads">Abrir</Link>
      </Button>
    );
  }
  return (
    <>
      <Button asChild>
        <Link href="/sign-up">Criar conta</Link>
      </Button>
      <Button asChild variant="outline">
        <Link href="/sign-in">Entrar</Link>
      </Button>
    </>
  );
}

export default function HomePage() {
  return (
    <div className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-16">
      <h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-tight md:text-6xl">{APP_NAME}</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{APP_DESCRIPTION}</p>
      <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
        Busque a música, veja a capa e baixe quando o arquivo estiver liberado. Se a música já está no
        computador, use Pasta.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Suspense fallback={<p className="text-sm text-muted-foreground">Carregando...</p>}>
          <HomeActions />
        </Suspense>
      </div>
    </div>
  );
}
