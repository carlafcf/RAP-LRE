import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ROTULO_NIVEL } from "@/lib/aulas";

export default async function AulaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const aula = await db.aula.findUnique({ where: { id } });
  if (!aula) notFound();

  return (
    <article className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">{aula.titulo}</h1>
        <p className="text-zinc-600 dark:text-zinc-400">{aula.resumo}</p>
        <p className="flex flex-wrap gap-2 text-sm text-zinc-500">
          <span>{ROTULO_NIVEL[aula.nivel]}</span>·<span>{aula.duracaoMinutos} min</span>
          {aula.plataforma && <>·<span>{aula.plataforma}</span></>}
        </p>
        {aula.origem === "IA" && (
          <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
            Aula gerada por IA. Revise o conteúdo antes de ministrar.
          </p>
        )}
      </header>

      <Lista titulo="Objetivos" itens={aula.objetivos} />
      <Lista titulo="Materiais" itens={aula.materiais} />

      <section>
        <h2 className="mb-2 text-lg font-semibold">Roteiro</h2>
        <div className="whitespace-pre-wrap leading-relaxed">{aula.roteiro}</div>
      </section>

      {aula.avaliacao && (
        <section>
          <h2 className="mb-2 text-lg font-semibold">Avaliação</h2>
          <p className="whitespace-pre-wrap">{aula.avaliacao}</p>
        </section>
      )}
    </article>
  );
}

function Lista({ titulo, itens }: { titulo: string; itens: string[] }) {
  if (itens.length === 0) return null;
  return (
    <section>
      <h2 className="mb-2 text-lg font-semibold">{titulo}</h2>
      <ul className="list-disc pl-5">
        {itens.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </section>
  );
}
