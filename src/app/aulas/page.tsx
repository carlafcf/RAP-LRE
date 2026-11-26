import Link from "next/link";
import { db } from "@/lib/db";
import { disciplinasAprovadas } from "@/lib/aulas";
import { Campo, estiloCampo } from "@/components/ui";

export const metadata = { title: "Catálogo de aulas · RAP-LRE" };

export default async function CatalogoPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; disciplina?: string; conteudo?: string }>;
}) {
  const { q = "", disciplina = "", conteudo = "" } = await searchParams;
  const disciplinas = await disciplinasAprovadas();
  const conteudosDaDisciplina = disciplinas.find((d) => d.id === disciplina)?.conteudos ?? [];

  const aulas = await db.aula.findMany({
    where: {
      // Uma aula entra no filtro da disciplina se estiver ligada a ela ou a algum conteúdo dela.
      ...(disciplina && {
        OR: [{ disciplinas: { some: { id: disciplina } } }, { conteudos: { some: { disciplinaId: disciplina } } }],
      }),
      ...(conteudo && { conteudos: { some: { id: conteudo } } }),
      ...(q && {
        AND: [
          {
            OR: [
              { titulo: { contains: q, mode: "insensitive" } },
              { objetivo: { contains: q, mode: "insensitive" } },
              { descricaoAtividade: { contains: q, mode: "insensitive" } },
              { linguagem: { contains: q, mode: "insensitive" } },
              { kits: { has: q } },
            ],
          },
        ],
      }),
    },
    include: {
      disciplinas: { select: { nome: true }, orderBy: { nome: "asc" } },
      arquivos: { where: { tipo: "FOTO_ROBO" }, take: 1, orderBy: { criadoEm: "asc" } },
    },
    orderBy: { criadoEm: "desc" },
    take: 60,
  });

  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">Catálogo de aulas</h1>

      <form className="grid gap-3 sm:grid-cols-[1fr_200px_200px_auto] sm:items-end">
        <Campo rotulo="Buscar">
          <input name="q" defaultValue={q} placeholder="Tema, kit, linguagem..." className={estiloCampo} />
        </Campo>
        <Campo rotulo="Disciplina">
          <select name="disciplina" defaultValue={disciplina} className={estiloCampo}>
            <option value="">Todas</option>
            {disciplinas.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nome}
              </option>
            ))}
          </select>
        </Campo>
        <Campo rotulo="Conteúdo">
          <select name="conteudo" defaultValue={conteudo} className={estiloCampo} disabled={!disciplina}>
            <option value="">{disciplina ? "Todos" : "Escolha a disciplina"}</option>
            {conteudosDaDisciplina.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </Campo>
        <button className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-semibold dark:border-zinc-700">
          Filtrar
        </button>
      </form>

      {aulas.length === 0 ? (
        <p className="text-zinc-600 dark:text-zinc-400">
          Nenhuma aula encontrada. <Link href="/aulas/nova" className="underline">Cadastre</Link> ou{" "}
          <Link href="/aulas/gerar" className="underline">gere com IA</Link> uma aula.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {aulas.map((a) => (
            <li key={a.id}>
              <Link
                href={`/aulas/${a.id}`}
                className="flex h-full flex-col overflow-hidden rounded-lg border border-zinc-200 hover:border-indigo-400 dark:border-zinc-800"
              >
                {a.arquivos[0] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.arquivos[0].url} alt="" className="aspect-video w-full object-cover" />
                )}
                <span className="flex flex-1 flex-col gap-2 p-4">
                  <span className="font-semibold">{a.titulo}</span>
                  {a.objetivo && <span className="line-clamp-3 text-sm text-zinc-600 dark:text-zinc-400">{a.objetivo}</span>}
                  <span className="mt-auto flex flex-wrap gap-x-2 text-xs text-zinc-500">
                    {[...a.disciplinas.map((d) => d.nome), ...a.kits, a.linguagem].filter(Boolean).join(" · ")}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
