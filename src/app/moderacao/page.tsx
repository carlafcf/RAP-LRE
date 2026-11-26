import { db } from "@/lib/db";
import { exigirModerador } from "@/lib/sessao";
import { FormularioDecisao } from "./decisao";

export const metadata = { title: "Moderação · RAP-LRE" };

export default async function ModeracaoPage() {
  await exigirModerador("/moderacao");

  const autor = { select: { name: true, email: true } };
  const [disciplinas, conteudos] = await Promise.all([
    db.disciplina.findMany({ where: { status: "PENDENTE" }, orderBy: { criadoEm: "asc" }, include: { propostoPor: autor } }),
    db.conteudo.findMany({
      where: { status: "PENDENTE" },
      orderBy: { criadoEm: "asc" },
      include: { propostoPor: autor, disciplina: { select: { nome: true } } },
    }),
  ]);

  const itens = [
    ...disciplinas.map((d) => ({ tipo: "disciplina" as const, id: d.id, rotulo: d.nome, propostoPor: d.propostoPor, criadoEm: d.criadoEm })),
    ...conteudos.map((c) => ({
      tipo: "conteudo" as const,
      id: c.id,
      rotulo: `${c.disciplina.nome}: ${c.nome}`,
      propostoPor: c.propostoPor,
      criadoEm: c.criadoEm,
    })),
  ];

  return (
    <section className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Moderação</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Disciplinas e conteúdos propostos por professores. Ao aprovar, passam a aparecer no cadastro de aulas; a decisão
          é informada a quem propôs.
        </p>
      </div>

      {itens.length === 0 ? (
        <p className="text-sm text-zinc-500">Nenhuma proposta aguardando validação.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {itens.map((i) => (
            <li key={i.id} className="grid gap-3 rounded-lg border border-zinc-200 p-4 sm:grid-cols-[1fr_320px] dark:border-zinc-800">
              <div className="flex flex-col gap-1">
                <span className="text-xs uppercase text-zinc-500">{i.tipo === "disciplina" ? "Disciplina" : "Conteúdo"}</span>
                <span className="font-semibold">{i.rotulo}</span>
                <span className="text-xs text-zinc-500">
                  Proposto por {i.propostoPor?.name ?? "usuário removido"} em {i.criadoEm.toLocaleDateString("pt-BR")}
                </span>
              </div>
              <FormularioDecisao tipo={i.tipo} id={i.id} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
