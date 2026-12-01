import { db } from "@/lib/db";
import { exigirUsuario } from "@/lib/sessao";
import { FormularioConteudo, FormularioDisciplina } from "@/components/formulario-catalogo";
import { SeloStatus } from "@/components/ui";
import { proporConteudo, proporDisciplina } from "./actions";
import { MarcarVistas } from "./marcar-vistas";

export const metadata = { title: "Minhas propostas · RAP-LRE" };

const data = (d: Date | null) => (d ? d.toLocaleDateString("pt-BR") : "");

export default async function PropostasPage() {
  const u = await exigirUsuario("/propostas");

  const [disciplinas, minhasDisciplinas, meusConteudos] = await Promise.all([
    db.disciplina.findMany({ where: { status: "APROVADA" }, orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
    db.disciplina.findMany({ where: { propostoPorId: u.id }, orderBy: { criadoEm: "desc" } }),
    db.conteudo.findMany({
      where: { propostoPorId: u.id },
      orderBy: { criadoEm: "desc" },
      include: { disciplina: { select: { nome: true } } },
    }),
  ]);

  const propostas = [
    ...minhasDisciplinas.map((d) => ({ ...d, tipo: "Disciplina", rotulo: d.nome })),
    ...meusConteudos.map((c) => ({ ...c, tipo: "Conteúdo", rotulo: `${c.disciplina.nome}: ${c.nome}` })),
  ].sort((a, b) => b.criadoEm.getTime() - a.criadoEm.getTime());

  return (
    <section className="flex flex-col gap-8">
      <MarcarVistas haNovas={propostas.some((p) => !p.decisaoVista)} />
      <div>
        <h1 className="text-2xl font-bold">Minhas propostas</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Proponha disciplinas e conteúdos que ainda não existem. Eles passam a valer depois de validados por um
          moderador, e a decisão aparece aqui.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
          <h2 className="mb-3 font-semibold">Propor disciplina</h2>
          <FormularioDisciplina acao={proporDisciplina} rotuloBotao="Enviar proposta" />
        </div>
        <div className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
          <h2 className="mb-3 font-semibold">Propor conteúdo</h2>
          <FormularioConteudo acao={proporConteudo} rotuloBotao="Enviar proposta" disciplinas={disciplinas} />
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold">Propostas enviadas</h2>
        {propostas.length === 0 ? (
          <p className="text-sm text-zinc-500">Você ainda não enviou propostas.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {propostas.map((p) => (
              <li key={p.id} className="flex flex-col gap-1 p-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs uppercase text-zinc-500">{p.tipo}</span>
                  <span className="font-semibold">{p.rotulo}</span>
                  <SeloStatus status={p.status} />
                  {!p.decisaoVista && (
                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">Novo</span>
                  )}
                </div>
                <span className="text-xs text-zinc-500">
                  Enviada em {data(p.criadoEm)}
                  {p.decididoEm && ` · decidida em ${data(p.decididoEm)}`}
                </span>
                {p.status === "RECUSADA" && p.motivoRecusa && (
                  <span className="text-red-700 dark:text-red-400">Motivo: {p.motivoRecusa}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
