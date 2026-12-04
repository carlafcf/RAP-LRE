import Link from "next/link";
import { usuarioAtual } from "@/lib/sessao";
import { ROTULO_ORDEM, buscarAulas, dadosLeitor, filtrosDaUrl, opcoesDeBusca, type Ordem } from "@/lib/vitrine";
import { BuscaAulas } from "@/components/busca-aulas";
import { rotuloAno } from "@/lib/anos-escolares";
import { nomeCompeticao } from "@/lib/competicoes";
import { GradeAulas } from "@/components/cartao-aula";

export const metadata = { title: "Catálogo de aulas · RAP-LRE" };

const LIMITE = 60;

export default async function CatalogoPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const filtros = filtrosDaUrl(params);
  const ordem: Ordem = params.ordem && params.ordem in ROTULO_ORDEM ? (params.ordem as Ordem) : "relevancia";

  const u = await usuarioAtual();
  const leitor = await dadosLeitor(u?.perfilCompleto ? u.id : undefined);
  const [opcoes, aulas] = await Promise.all([opcoesDeBusca(), buscarAulas({ filtros, leitor, ordem, limite: LIMITE })]);

  // Descrição dos filtros ativos, para o professor saber o que está vendo.
  const ativos = [
    filtros.nome && `“${filtros.nome}”`,
    filtros.disciplina && opcoes.disciplinas.find((d) => d.id === filtros.disciplina)?.nome,
    filtros.autor && `por ${opcoes.autores.find((a) => a.id === filtros.autor)?.name ?? "autor"}`,
    filtros.equipamento && `equipamento “${filtros.equipamento}”`,
    filtros.linguagem,
    filtros.ano && rotuloAno(filtros.ano),
    filtros.duracaoMax && `até ${filtros.duracaoMax} min`,
    filtros.competicao && `🏆 ${nomeCompeticao(filtros.competicao)}`,
  ].filter(Boolean);

  return (
    <section className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight">Catálogo de aulas</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Busque por tema, disciplina, ano escolar, autor, equipamento, linguagem, duração ou competição.
        </p>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-zinc-50/60 p-4 sm:p-5 dark:border-zinc-800 dark:bg-zinc-900/40">
        <BuscaAulas opcoes={opcoes} valores={filtros} ordem={ordem} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-zinc-600 dark:text-zinc-400">
        <p>
          {aulas.length === LIMITE ? `Mostrando as ${LIMITE} primeiras` : `${aulas.length} ${aulas.length === 1 ? "aula" : "aulas"}`}
          {ativos.length > 0 && <> · {ativos.join(" · ")}</>} · {ROTULO_ORDEM[ordem].toLowerCase()}
        </p>
        {ativos.length > 0 && (
          <Link href="/aulas" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
            Limpar filtros
          </Link>
        )}
      </div>

      {aulas.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
          Nenhuma aula encontrada com esses filtros.{" "}
          <Link href="/aulas/gerar" className="font-semibold text-indigo-600 underline dark:text-indigo-400">
            Que tal gerar uma com IA?
          </Link>
        </div>
      ) : (
        <GradeAulas aulas={aulas} logado={Boolean(leitor)} />
      )}
    </section>
  );
}
