export const instant = false;

import { AcquisitionSearch } from "@/components/acquisition/acquisition-search";

export default async function DownloadsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Baixar</h1>
        <p className="text-sm text-muted-foreground">
          Busque a música, confira a capa e baixe uma ou várias de uma vez quando o arquivo estiver liberado.
          Se a música já está no computador, use Pasta.
        </p>
      </div>
      <AcquisitionSearch initialQuery={params.q ?? ""} />
    </div>
  );
}
