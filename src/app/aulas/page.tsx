import Link from "next/link";
import { db } from "@/lib/db";
import { NIVEIS, ROTULO_NIVEL, type Nivel } from "@/lib/aulas";
import { Campo, SeletorNivel, estiloCampo } from "./campos";

export const metadata = { title: "Catálogo de aulas · RAP-LRE" };

export default async function CatalogoPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; nivel?: string }>;
}) {
  const { q = "", nivel = "" } = await searchParams;
  const nivelValido = (NIVEIS as readonly string[]).includes(nivel) ? (nivel as Nivel) : undefined;

  const aulas = await db.aula.findMany({
    where: {
      nivel: nivelValido,
      ...(q && {
        OR: [
          { titulo: { contains: q, mode: "insensitive" } },
          { resumo: { contains: q, mode: "insensitive" } },
          { plataforma: { contains: q, mode: "insensitive" } },
          { palavrasChave: { has: q.toLowerCase() } },
        ],
      }),
    },
    orderBy: { criadoEm: "desc" },
    take: 50,
  });

  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">Catálogo de aulas</h1>

      <form className="grid gap-3 sm:grid-cols-[1fr_220px_auto] sm:items-end">
        <Campo rotulo="Buscar">
          <input name="q" defaultValue={q} placeholder="Tema, kit, palavra-chave..." className={estiloCampo} />
        </Campo>
        <Campo rotulo="Etapa">
          <SeletorNivel padrao={nivelValido ?? ""} />
        </Campo>
        <button className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-semibold dark:border-zinc-700">
          Filtrar
        </button>
      </form>

      {aulas.length === 0 ? (
        <p className="text-zinc-600 dark:text-zinc-400">
          Nenhuma aula encontrada. <Link href="/aulas/nova" className="underline">Cadastre</Link> ou{" "}
          <Link href="/aulas/gerar" className="underline">gere com IA</Link> a primeira.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {aulas.map((a) => (
            <li key={a.id}>
              <Link
                href={`/aulas/${a.id}`}
                className="flex h-full flex-col gap-2 rounded-lg border border-zinc-200 p-4 hover:border-indigo-400 dark:border-zinc-800"
              >
                <span className="font-semibold">{a.titulo}</span>
                <span className="text-sm text-zinc-600 dark:text-zinc-400">{a.resumo}</span>
                <span className="mt-auto flex flex-wrap gap-2 text-xs text-zinc-500">
                  <span>{ROTULO_NIVEL[a.nivel]}</span>·<span>{a.duracaoMinutos} min</span>
                  {a.plataforma && <>·<span>{a.plataforma}</span></>}
                  {a.origem === "IA" && <>·<span>Gerada por IA</span></>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
