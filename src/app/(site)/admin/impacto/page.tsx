import Link from "next/link";
import { exigirAdmin } from "@/lib/sessao";
import { ESTADOS } from "@/lib/estados";
import { ROTULO_METRICA, dadosDeImpacto, type Metrica } from "@/lib/impacto";
import { rotuloAno, ANOS_ESCOLARES } from "@/lib/anos-escolares";
import { nomeCompeticao } from "@/lib/competicoes";
import { BarrasMensais, MapaEstados, NumeroDestaque, Ranking } from "@/components/graficos";

export const metadata = { title: "Painel de impacto · RAP-LRE" };

const EXPORTACOES = [
  { tipo: "aulas", titulo: "Aulas", texto: "Uma linha por aula: disciplinas, anos, duração, kit, linguagem, competições, engajamento e estado do autor." },
  { tipo: "execucoes", titulo: "Execuções e relatos", texto: "Uma linha por execução: mês, estado, ano escolar, tempo real e dificuldade (sem o texto do relato)." },
  { tipo: "professores", titulo: "Professores", texto: "Uma linha por professor: estado, mês de cadastro, interesses e números de participação." },
];

export default async function ImpactoPage({ searchParams }: { searchParams: Promise<{ metrica?: string }> }) {
  await exigirAdmin("/admin/impacto");
  const { metrica: m } = await searchParams;
  const metrica: Metrica = m === "aulas" || m === "execucoes" ? m : "professores";
  const d = await dadosDeImpacto();
  const ordemAnos = ANOS_ESCOLARES.map((a) => a.codigo as string);

  return (
    <section className="flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <Link href="/admin" className="text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
          ← Administração
        </Link>
        <h1 className="text-3xl font-extrabold tracking-tight">Painel de impacto</h1>
        <p className="max-w-3xl text-zinc-600 dark:text-zinc-400">
          Alcance do RAP-LRE para relatórios, artigos e editais. Aulas bloqueadas não entram nos números.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <NumeroDestaque valor={d.totais.aulas} rotulo="Planos de aula" detalhe={d.totais.adaptacoes === 1 ? "1 adaptação de outra aula" : `${d.totais.adaptacoes} adaptações de outras aulas`} />
        <NumeroDestaque valor={d.totais.professores} rotulo="Professores cadastrados" detalhe={`${d.totais.autores} já publicaram aulas`} />
        <NumeroDestaque valor={d.totais.execucoes} rotulo="Execuções em sala" detalhe={`${d.totais.relatos} com relato de como foi`} />
        <NumeroDestaque valor={d.estadosAlcancados} rotulo="Estados alcançados" detalhe={`${d.totais.curtidas} curtidas · ${d.totais.comentarios} comentários`} />
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4 rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold">Por estado</h2>
            <nav className="flex rounded-xl bg-zinc-100 p-1 text-sm dark:bg-zinc-800" aria-label="Escolher o que o mapa mostra">
              {(Object.keys(ROTULO_METRICA) as Metrica[]).map((k) => (
                <Link
                  key={k}
                  href={`/admin/impacto?metrica=${k}`}
                  aria-current={k === metrica ? "page" : undefined}
                  className={`rounded-lg px-3 py-1.5 font-semibold ${k === metrica ? "bg-white shadow-sm dark:bg-zinc-950" : "text-zinc-500"}`}
                >
                  {ROTULO_METRICA[k]}
                </Link>
              ))}
            </nav>
          </div>
          <MapaEstados valores={d.estados[metrica]} rotulo={ROTULO_METRICA[metrica]} />
          <details className="text-sm">
            <summary className="cursor-pointer font-semibold text-indigo-600 dark:text-indigo-400">Ver tabela por estado</summary>
            <table className="mt-3 w-full text-left tabular-nums">
              <thead className="text-xs uppercase text-zinc-500">
                <tr>
                  <th className="py-1">Estado</th>
                  <th className="py-1 text-right">Professores</th>
                  <th className="py-1 text-right">Aulas</th>
                  <th className="py-1 text-right">Execuções</th>
                </tr>
              </thead>
              <tbody>
                {ESTADOS.filter((e) => d.estados.professores[e.uf] || d.estados.aulas[e.uf] || d.estados.execucoes[e.uf]).map((e) => (
                  <tr key={e.uf} className="border-t border-zinc-100 dark:border-zinc-800">
                    <td className="py-1">{e.nome}</td>
                    <td className="py-1 text-right">{d.estados.professores[e.uf] ?? 0}</td>
                    <td className="py-1 text-right">{d.estados.aulas[e.uf] ?? 0}</td>
                    <td className="py-1 text-right">{d.estados.execucoes[e.uf] ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </div>

        <div className="flex flex-col gap-6 rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
          <h2 className="text-lg font-bold">Últimos 12 meses</h2>
          <BarrasMensais dados={d.mensal.aulas} rotulo="Aulas publicadas" />
          <BarrasMensais dados={d.mensal.execucoes} rotulo="Execuções em sala" />
          <BarrasMensais dados={d.mensal.professores} rotulo="Novos professores" />
        </div>
      </div>

      <div className="grid gap-8 rounded-2xl border border-zinc-200 p-5 sm:grid-cols-2 lg:grid-cols-3 dark:border-zinc-800">
        <Ranking titulo="Disciplinas (aulas)" itens={d.rankings.disciplinas.map((r) => ({ rotulo: r.chave, total: r.total }))} />
        <Ranking titulo="Kits e controladores (aulas)" itens={d.rankings.kits.map((r) => ({ rotulo: r.chave, total: r.total }))} />
        <Ranking titulo="Linguagens (aulas)" itens={d.rankings.linguagens.map((r) => ({ rotulo: r.chave, total: r.total }))} />
        <Ranking
          titulo="Anos escolares (aulas)"
          itens={[...d.rankings.anos]
            .sort((a, b) => ordemAnos.indexOf(a.chave) - ordemAnos.indexOf(b.chave))
            .map((r) => ({ rotulo: rotuloAno(r.chave), total: r.total }))}
        />
        <Ranking titulo="Competições (aulas)" itens={d.rankings.competicoes.map((r) => ({ rotulo: nomeCompeticao(r.chave), total: r.total }))} />
      </div>

      <div className="flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-bold">Exportar dados anônimos (CSV)</h2>
          <p className="max-w-3xl text-sm text-zinc-600 dark:text-zinc-400">
            Sem nomes, e-mails, cidades ou textos livres; professores e aulas aparecem com códigos que não revelam quem são.
            Arquivos separados por “;” (abrem direto no Excel em português). Para uso em pesquisa com seres humanos, lembre de
            passar pelo comitê de ética.
          </p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-3">
          {EXPORTACOES.map((e) => (
            <li key={e.tipo}>
              <a
                href={`/api/admin/exportar/${e.tipo}`}
                download
                className="flex h-full flex-col gap-1 rounded-2xl border border-zinc-200 p-4 transition hover:border-indigo-400 dark:border-zinc-800"
              >
                <span className="font-bold">⬇️ {e.titulo}.csv</span>
                <span className="text-xs text-zinc-600 dark:text-zinc-400">{e.texto}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
