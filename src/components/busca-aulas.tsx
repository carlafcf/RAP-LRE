import type { Filtros, OpcoesBusca, Ordem } from "@/lib/vitrine";
import { OPCOES_DURACAO, ROTULO_ORDEM } from "@/lib/vitrine";
import { ETAPAS } from "@/lib/anos-escolares";
import { COMPETICOES } from "@/lib/competicoes";

const campo =
  "w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";

const COLUNAS: Record<number, string> = { 3: "lg:grid-cols-3", 4: "lg:grid-cols-4", 5: "lg:grid-cols-5" };

/**
 * Busca de planos de aula por texto, disciplina, ano escolar, autor, equipamento e linguagem
 * (e, no catálogo, duração, competição e ordenação).
 * É um formulário GET para /aulas: funciona sem JavaScript e o resultado tem link compartilhável.
 */
export function BuscaAulas({
  opcoes,
  valores = {},
  ordem,
  variante = "catalogo",
  acao = "/aulas",
  semAutor = false,
}: {
  opcoes: OpcoesBusca;
  valores?: Filtros;
  /** Quando informado, mostra o seletor de ordenação (catálogo). */
  ordem?: Ordem;
  variante?: "destaque" | "catalogo";
  /** Página que recebe a busca (ex.: a página de um professor). */
  acao?: string;
  /** Esconde o filtro de autor (na página do próprio professor). */
  semAutor?: boolean;
}) {
  const destaque = variante === "destaque";
  const rotulo = `flex flex-col gap-1 text-xs font-semibold ${destaque ? "text-indigo-100" : "text-zinc-600 dark:text-zinc-400"}`;

  return (
    <form action={acao} role="search" className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Buscar aulas</span>
          <svg className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2.2" />
            <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
          <input
            name="nome"
            defaultValue={valores.nome}
            placeholder="Buscar aulas: tema, sensor, kit, linguagem..."
            className={`${campo} pl-11 ${destaque ? "py-3.5 text-base shadow-lg" : ""}`}
          />
        </label>
        <button
          className={`rounded-xl px-6 text-sm font-bold transition hover:-translate-y-0.5 ${
            destaque
              ? "bg-amber-300 py-3.5 text-amber-950 shadow-lg hover:bg-amber-200"
              : "bg-indigo-600 py-2.5 text-white hover:bg-indigo-700"
          }`}
        >
          Buscar
        </button>
      </div>

      <div className={`grid gap-3 sm:grid-cols-2 ${ordem ? "lg:grid-cols-4" : COLUNAS[5 - (semAutor ? 1 : 0)]}`}>
        <label className={rotulo}>
          Disciplina
          <select name="disciplina" defaultValue={valores.disciplina ?? ""} className={campo}>
            <option value="">Todas</option>
            {opcoes.disciplinas.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nome}
              </option>
            ))}
          </select>
        </label>
        <label className={rotulo}>
          Ano escolar
          <select name="ano" defaultValue={valores.ano ?? ""} className={campo}>
            <option value="">Todos</option>
            {ETAPAS.map(({ etapa, anos }) => (
              <optgroup key={etapa} label={etapa}>
                {anos.map((a) => (
                  <option key={a.codigo} value={a.codigo}>
                    {a.rotulo}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        {!semAutor && (
          <label className={rotulo}>
            Autor
            <select name="autor" defaultValue={valores.autor ?? ""} className={campo}>
              <option value="">Todos</option>
              {opcoes.autores.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className={rotulo}>
          Equipamento
          <input
            name="equipamento"
            list="equipamentos"
            defaultValue={valores.equipamento}
            placeholder="Arduino, SPIKE..."
            className={campo}
          />
          <datalist id="equipamentos">
            {opcoes.equipamentos.map((e) => (
              <option key={e} value={e} />
            ))}
          </datalist>
        </label>
        <label className={rotulo}>
          Linguagem
          <select name="linguagem" defaultValue={valores.linguagem ?? ""} className={campo}>
            <option value="">Todas</option>
            {opcoes.linguagens.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>
        {ordem && (
          <>
            <label className={rotulo}>
              Duração
              <select name="duracao" defaultValue={valores.duracaoMax ? String(valores.duracaoMax) : ""} className={campo}>
                <option value="">Qualquer</option>
                {OPCOES_DURACAO.map((m) => (
                  <option key={m} value={m}>
                    Até {m} min
                  </option>
                ))}
              </select>
            </label>
            <label className={rotulo}>
              Competição
              <select name="competicao" defaultValue={valores.competicao ?? ""} className={campo}>
                <option value="">Todas</option>
                {COMPETICOES.map((c) => (
                  <option key={c.codigo} value={c.codigo}>
                    {`${c.sigla} · ${c.nome}`}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        {ordem && (
          <label className={rotulo}>
            Ordenar por
            <select name="ordem" defaultValue={ordem} className={campo}>
              {Object.entries(ROTULO_ORDEM).map(([v, r]) => (
                <option key={v} value={v}>
                  {r}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
    </form>
  );
}
