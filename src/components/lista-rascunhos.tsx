import Link from "next/link";
import { excluirRascunho } from "@/app/(site)/aulas/rascunhos";

type Item = { id: string; titulo: string; quando: string; promptIa: string | null; adaptadaDeId: string | null };

/** Rascunhos de aula do professor, com atalhos para continuar ou apagar. */
export function ListaRascunhos({ rascunhos, titulo = "Seus rascunhos" }: { rascunhos: Item[]; titulo?: string }) {
  if (!rascunhos.length) return null;
  return (
    <section aria-label={titulo} className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5 dark:border-amber-900/60 dark:bg-amber-950/20">
      <h2 className="font-bold">
        📝 {titulo} <span className="font-normal text-zinc-500">({rascunhos.length})</span>
      </h2>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">Aulas que você começou e ainda não publicou. Só você vê.</p>
      <ul className="mt-3 flex flex-col divide-y divide-amber-200/70 dark:divide-amber-900/40">
        {rascunhos.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <div className="min-w-0">
              <Link href={`/aulas/nova?rascunho=${r.id}`} className="font-semibold hover:text-indigo-700 hover:underline dark:hover:text-indigo-300">
                {r.titulo}
              </Link>
              <p className="text-xs text-zinc-500">
                Salvo {r.quando}
                {r.adaptadaDeId ? " · adaptação" : r.promptIa ? " · gerada com IA" : ""}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href={`/aulas/nova?rascunho=${r.id}`}
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
              >
                Continuar
              </Link>
              <form action={excluirRascunho}>
                <input type="hidden" name="id" value={r.id} />
                <button className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-zinc-500 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40">
                  Apagar
                </button>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
