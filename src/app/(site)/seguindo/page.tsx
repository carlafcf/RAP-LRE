import Link from "next/link";
import { db } from "@/lib/db";
import { exigirUsuario } from "@/lib/sessao";
import { BotaoSeguir } from "@/components/botao-seguir";

export const metadata = { title: "Quem eu sigo · RAP-LRE" };

/** Professores que o usuário segue (recebe aviso quando publicam aulas novas). */
export default async function SeguindoPage() {
  const u = await exigirUsuario("/seguindo");
  const seguindo = await db.seguidor.findMany({
    where: { seguidorId: u.id },
    orderBy: { criadoEm: "desc" },
    select: {
      criadoEm: true,
      seguido: {
        select: {
          id: true,
          name: true,
          cidade: true,
          estado: true,
          _count: { select: { aulas: { where: { bloqueada: false } } } },
        },
      },
    },
  });

  return (
    <section className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight">Quem eu sigo</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Você recebe um aviso quando estes professores publicam aulas novas. Para seguir alguém, use o botão “+ Seguir” na página
          do professor.
        </p>
      </div>

      {seguindo.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
          Você ainda não segue nenhum professor. Encontre aulas no{" "}
          <Link href="/aulas" className="font-semibold text-indigo-600 underline dark:text-indigo-400">
            catálogo
          </Link>{" "}
          e clique no nome do autor para ver o perfil dele.
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {seguindo.map(({ seguido: p, criadoEm }) => (
            <li
              key={p.id}
              className="flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-lg font-extrabold text-white" aria-hidden="true">
                {p.name.charAt(0).toUpperCase()}
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <Link href={`/professores/${p.id}`} className="truncate font-bold hover:text-indigo-600 dark:hover:text-indigo-400">
                  {p.name}
                </Link>
                <span className="truncate text-sm text-zinc-500">
                  {[p.cidade && `${p.cidade}/${p.estado}`, `${p._count.aulas} ${p._count.aulas === 1 ? "aula" : "aulas"}`]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
                <span className="text-xs text-zinc-400">Desde {criadoEm.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}</span>
              </div>
              <BotaoSeguir professorId={p.id} seguindo logado claro />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
