import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { exigirUsuario } from "@/lib/sessao";
import { buscarAulas, dadosLeitor } from "@/lib/vitrine";
import { GradeAulas } from "@/components/cartao-aula";
import { removerDaPasta } from "../actions";
import { GerirPasta } from "../formularios";
import { ReordenarPasta } from "./reordenar";

function BotaoRemover({ pastaId, aulaId }: { pastaId: string; aulaId: string }) {
  return (
    <form action={removerDaPasta} className="self-end">
      <input type="hidden" name="pastaId" value={pastaId} />
      <input type="hidden" name="aulaId" value={aulaId} />
      <button className="text-xs font-semibold text-zinc-500 hover:text-red-600">Remover desta pasta</button>
    </form>
  );
}

export default async function PastaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await exigirUsuario(`/pastas/${id}`);
  const pasta = await db.pasta.findFirst({
    where: { id, usuarioId: u.id },
    select: {
      id: true,
      nome: true,
      itens: {
        orderBy: [{ ordem: "asc" }, { criadoEm: "asc" }],
        select: { aula: { select: { id: true, titulo: true, bloqueada: true } } },
      },
    },
  });
  if (!pasta) notFound();

  // Aulas na ordem escolhida pelo professor (Aula 1, 2, 3...).
  const ordem = new Map(pasta.itens.map((it, i) => [it.aula.id, i]));
  const leitor = await dadosLeitor(u.id);
  const aulas = (
    await buscarAulas({ leitor, onde: { itensPasta: { some: { pastaId: pasta.id } } }, limite: 500 })
  ).sort((a, b) => ordem.get(a.id)! - ordem.get(b.id)!);
  const indisponiveis = pasta.itens.map((it) => it.aula).filter((a) => a.bloqueada);

  return (
    <section className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <Link href="/pastas" className="text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
          ← Minhas pastas
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-3xl font-extrabold tracking-tight">
              <span aria-hidden="true">📁</span> {pasta.nome}
            </h1>
            <p className="text-zinc-600 dark:text-zinc-400">
              {pasta.itens.length} {pasta.itens.length === 1 ? "aula salva" : "aulas salvas"}
            </p>
          </div>
          <GerirPasta pastaId={pasta.id} nome={pasta.nome} />
        </div>
      </div>

      {indisponiveis.length > 0 && (
        <div className="flex flex-col gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm dark:border-red-900 dark:bg-red-950/40">
          <p className="font-bold text-red-900 dark:text-red-100">
            ⛔ {indisponiveis.length === 1 ? "Uma aula desta pasta está indisponível" : `${indisponiveis.length} aulas desta pasta estão indisponíveis`}
          </p>
          <p className="text-red-900/80 dark:text-red-100/80">
            {indisponiveis.length === 1
              ? "Foi bloqueada pela administração. Se for liberada, volta a aparecer aqui e você recebe um aviso."
              : "Foram bloqueadas pela administração. Se forem liberadas, voltam a aparecer aqui e você recebe um aviso."}
          </p>
          <ul className="flex flex-col gap-1.5">
            {indisponiveis.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2 dark:bg-zinc-900">
                <span className="text-zinc-500 line-through decoration-zinc-300">{a.titulo}</span>
                <BotaoRemover pastaId={pasta.id} aulaId={a.id} />
              </li>
            ))}
          </ul>
        </div>
      )}

      {aulas.length === 0 && indisponiveis.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
          Esta pasta está vazia. Use o botão 🔖 nas aulas do{" "}
          <Link href="/aulas" className="font-semibold text-indigo-600 underline dark:text-indigo-400">
            catálogo
          </Link>{" "}
          para salvar aqui.
        </div>
      ) : (
        <ReordenarPasta
          pastaId={pasta.id}
          itens={pasta.itens.map(({ aula }) => ({
            id: aula.id,
            titulo: aula.titulo,
            bloqueada: aula.bloqueada,
            foto: aulas.find((a) => a.id === aula.id)?.foto ?? null,
          }))}
        >
          <GradeAulas
            aulas={aulas}
            logado
            numero={(a) => ordem.get(a.id)! + 1}
            rodape={(a) => <BotaoRemover pastaId={pasta.id} aulaId={a.id} />}
          />
        </ReordenarPasta>
      )}
    </section>
  );
}
