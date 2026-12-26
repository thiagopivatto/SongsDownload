import Link from "next/link";
import { LibraryTable } from "@/components/library/library-table";

export default function LibraryPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Arquivos da pasta</h1>
      <LibraryTable />
      <Link href="/scanner" className="text-sm text-primary hover:underline">
        Escolher outra pasta
      </Link>
    </div>
  );
}
