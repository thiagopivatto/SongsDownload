import { ImportForm } from "@/components/collections/import-form";

export default function ImportPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Importar</h1>
        <p className="text-sm text-muted-foreground">
          Cole um link do catálogo. A importação salva nomes e capas. Ela não baixa o áudio.
        </p>
      </div>
      <ImportForm />
    </div>
  );
}
