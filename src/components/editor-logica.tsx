"use client";

import {
  ACOES,
  CORES,
  EXEMPLO_LOGICA,
  SENSORES,
  descreverAcao,
  descreverCondicao,
  estadosDe,
  logicaEmPalavras,
  medidaDe,
  novaAcao,
  novaCondicao,
  novaRegra,
  regrasInalcancaveis,
  type Acao,
  type Condicao,
  type Logica,
  type Regra,
  type TipoAcao,
  type TipoSensor,
} from "@/lib/logica";

const controle =
  "rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-700 dark:bg-zinc-900";
const botaoIcone =
  "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-30 dark:hover:bg-zinc-800 dark:hover:text-zinc-200";
const botaoMais = "self-start rounded-lg px-2 py-1 text-sm font-semibold text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/50";

/** Monta a lógica do robô com regras "Quando... então...", sem precisar saber a sintaxe da linguagem. */
export function EditorLogica({ valor, onChange }: { valor: Logica; onChange: (l: Logica) => void }) {
  const inalcancaveis = regrasInalcancaveis(valor);
  const mudarRegra = (i: number, r: Regra) => onChange({ ...valor, regras: valor.regras.map((x, j) => (j === i ? r : x)) });
  const mover = (i: number, d: -1 | 1) => {
    const regras = [...valor.regras];
    [regras[i], regras[i + d]] = [regras[i + d], regras[i]];
    onChange({ ...valor, regras });
  };
  const palavras = logicaEmPalavras(valor);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Monte a lógica com regras <strong>Quando… então…</strong>, sem se preocupar com a sintaxe. O robô confere as regras
        o tempo todo, <strong>de cima para baixo</strong>, e faz a primeira que valer. Por isso, regras mais específicas
        (com “e”) vêm antes.
      </p>

      {valor.regras.length === 0 && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => onChange({ ...valor, regras: [novaRegra()] })} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700">
            + Criar a primeira regra
          </button>
          <button
            type="button"
            onClick={() => onChange({ ...EXEMPLO_LOGICA, descricao: valor.descricao })}
            className="rounded-xl border border-zinc-300 px-4 py-2 text-sm font-semibold hover:border-indigo-400 dark:border-zinc-700"
          >
            Ver um exemplo
          </button>
        </div>
      )}

      <ol className="flex flex-col gap-3">
        {valor.regras.map((r, i) => (
          <li key={i} className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-3 sm:p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-sm font-bold">Regra {i + 1}</span>
              <div className="flex items-center">
                <button type="button" className={botaoIcone} disabled={i === 0} onClick={() => mover(i, -1)} aria-label={`Subir regra ${i + 1}`} title="Subir (mais prioridade)">
                  ↑
                </button>
                <button type="button" className={botaoIcone} disabled={i === valor.regras.length - 1} onClick={() => mover(i, 1)} aria-label={`Descer regra ${i + 1}`} title="Descer">
                  ↓
                </button>
                <button
                  type="button"
                  className={botaoIcone}
                  onClick={() => onChange({ ...valor, regras: valor.regras.filter((_, j) => j !== i) })}
                  aria-label={`Apagar regra ${i + 1}`}
                  title="Apagar regra"
                >
                  ✕
                </button>
              </div>
            </div>

            <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">Quando</p>
            <div className="flex flex-col gap-2">
              {r.quando.map((c, k) => (
                <div key={k} className="flex flex-wrap items-center gap-2">
                  {k > 0 ? (
                    <select
                      aria-label="Ligação entre as condições"
                      value={r.juncao}
                      onChange={(e) => mudarRegra(i, { ...r, juncao: e.target.value as "e" | "ou" })}
                      className={`${controle} w-16 font-bold`}
                    >
                      <option value="e">e</option>
                      <option value="ou">ou</option>
                    </select>
                  ) : (
                    <span className="hidden w-16 sm:block" />
                  )}
                  <EditorCondicao
                    valor={c}
                    onChange={(nova) => mudarRegra(i, { ...r, quando: r.quando.map((x, j) => (j === k ? nova : x)) })}
                  />
                  <button
                    type="button"
                    className={botaoIcone}
                    onClick={() => mudarRegra(i, { ...r, quando: r.quando.filter((_, j) => j !== k) })}
                    aria-label="Remover condição"
                    title="Remover condição"
                  >
                    ✕
                  </button>
                </div>
              ))}
              <button type="button" className={botaoMais} onClick={() => mudarRegra(i, { ...r, quando: [...r.quando, { ...novaCondicao(), nome: "2" }] })}>
                + condição ({r.juncao === "e" ? "e" : "ou"}…)
              </button>
            </div>

            <p className="mb-1.5 mt-3 text-xs font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">Então</p>
            <ListaAcoes valor={r.entao} onChange={(entao) => mudarRegra(i, { ...r, entao })} />

            {inalcancaveis.has(i) && (
              <p role="alert" className="mt-3 rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-950 dark:bg-amber-950/60 dark:text-amber-100">
                ⚠️ Esta regra nunca vai acontecer: sempre que ela vale, a <strong>regra {inalcancaveis.get(i)! + 1}</strong> também
                vale e vem antes. Use ↑ para subir esta regra.
              </p>
            )}
          </li>
        ))}
      </ol>

      {valor.regras.length > 0 && (
        <>
          <button type="button" onClick={() => onChange({ ...valor, regras: [...valor.regras, novaRegra()] })} className={botaoMais}>
            + Nova regra
          </button>
          <div className="rounded-2xl border border-dashed border-zinc-300 p-3 sm:p-4 dark:border-zinc-700">
            <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-zinc-600 dark:text-zinc-400">Se nenhuma regra valer</p>
            <ListaAcoes valor={valor.senao} onChange={(senao) => onChange({ ...valor, senao })} vazio="O robô continua fazendo o que estava fazendo." />
          </div>
        </>
      )}

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold">Prefere explicar com suas palavras? (opcional)</span>
        <span className="text-xs text-zinc-500">Detalhes que não couberam nas regras, ou a lógica inteira em texto.</span>
        <textarea
          value={valor.descricao}
          onChange={(e) => onChange({ ...valor, descricao: e.target.value })}
          rows={3}
          placeholder="Ex.: o robô anda até encontrar um bloco; se o bloco for vermelho, leva para a lixeira da esquerda..."
          className={`${controle} px-3.5 py-2.5`}
        />
      </label>

      {palavras.length > 0 && (
        <div className="rounded-2xl bg-indigo-50 p-4 text-sm text-indigo-950 dark:bg-indigo-950/40 dark:text-indigo-100">
          <p className="mb-1 font-bold">Em palavras</p>
          <ul className="flex flex-col gap-0.5">
            {palavras.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function EditorCondicao({ valor: c, onChange }: { valor: Condicao; onChange: (c: Condicao) => void }) {
  const estados = estadosDe(c.sensor);
  const medida = medidaDe(c.sensor);
  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2" title={descreverCondicao(c)}>
      <select
        aria-label="Sensor"
        value={c.sensor}
        onChange={(e) => {
          const sensor = e.target.value as TipoSensor;
          onChange({ ...c, sensor, estado: Object.keys(estadosDe(sensor))[0], valor: "" });
        }}
        className={controle}
      >
        {Object.entries(SENSORES).map(([k, s]) => (
          <option key={k} value={k}>
            {s.rotulo}
          </option>
        ))}
      </select>
      {c.sensor === "outro" ? (
        <input
          aria-label="Condição"
          value={c.valor}
          onChange={(e) => onChange({ ...c, valor: e.target.value })}
          placeholder="Ex.: o cronômetro passar de 30 s"
          className={`${controle} min-w-48 flex-1`}
        />
      ) : (
        <>
          <input
            aria-label="Qual sensor (número ou nome)"
            value={c.nome}
            onChange={(e) => onChange({ ...c, nome: e.target.value })}
            placeholder="nº"
            title="Número ou nome do sensor (1, 2, esquerdo...)"
            className={`${controle} w-20`}
          />
          {Object.keys(estados).length > 1 ? (
            <select aria-label="Situação" value={c.estado} onChange={(e) => onChange({ ...c, estado: e.target.value })} className={controle}>
              {Object.entries(estados).map(([k, t]) => (
                <option key={k} value={k}>
                  {t}
                </option>
              ))}
            </select>
          ) : (
            <span className="text-sm text-zinc-600 dark:text-zinc-400">{Object.values(estados)[0]}</span>
          )}
          {c.sensor === "cor" && (
            <select aria-label="Cor" value={c.valor} onChange={(e) => onChange({ ...c, valor: e.target.value })} className={controle}>
              <option value="">cor…</option>
              {CORES.map((cor) => (
                <option key={cor}>{cor}</option>
              ))}
            </select>
          )}
          {medida && (
            <span className="flex items-center gap-1">
              <input
                aria-label={`Valor em ${medida.unidade}`}
                type="number"
                min={0}
                value={c.valor}
                onChange={(e) => onChange({ ...c, valor: e.target.value })}
                className={`${controle} w-20`}
              />
              <span className="text-sm text-zinc-500">{medida.unidade}</span>
            </span>
          )}
        </>
      )}
    </div>
  );
}

function ListaAcoes({ valor, onChange, vazio }: { valor: Acao[]; onChange: (a: Acao[]) => void; vazio?: string }) {
  return (
    <div className="flex flex-col gap-2">
      {valor.length === 0 && vazio && <p className="text-sm text-zinc-500">{vazio}</p>}
      {valor.map((a, k) => (
        <div key={k} className="flex flex-wrap items-center gap-2" title={descreverAcao(a)}>
          {k > 0 && <span className="w-16 text-sm font-semibold text-zinc-500 sm:text-right">depois</span>}
          {k === 0 && valor.length > 1 && <span className="hidden w-16 sm:block" />}
          <EditorAcao valor={a} onChange={(nova) => onChange(valor.map((x, j) => (j === k ? nova : x)))} />
          <button type="button" className={botaoIcone} onClick={() => onChange(valor.filter((_, j) => j !== k))} aria-label="Remover ação" title="Remover ação">
            ✕
          </button>
        </div>
      ))}
      <button type="button" className={botaoMais} onClick={() => onChange([...valor, valor.length ? { tipo: "esperar", valor: "1" } : novaAcao()])}>
        + ação
      </button>
    </div>
  );
}

function EditorAcao({ valor: a, onChange }: { valor: Acao; onChange: (a: Acao) => void }) {
  const parametro = ACOES[a.tipo].parametro;
  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
      <select
        aria-label="Ação"
        value={a.tipo}
        onChange={(e) => onChange({ tipo: e.target.value as TipoAcao, valor: e.target.value === "garra" ? "abrir" : "" })}
        className={controle}
      >
        {Object.entries(ACOES).map(([k, x]) => (
          <option key={k} value={k}>
            {x.rotulo}
          </option>
        ))}
      </select>
      {(parametro === "segundos" || parametro === "graus") && (
        <span className="flex items-center gap-1 text-sm text-zinc-500">
          {parametro === "segundos" && a.tipo !== "esperar" && "por"}
          <input
            aria-label={parametro === "graus" ? "Graus" : "Segundos"}
            type="number"
            min={0}
            step={parametro === "graus" ? 15 : 0.5}
            value={a.valor}
            onChange={(e) => onChange({ ...a, valor: e.target.value })}
            placeholder={a.tipo === "esperar" ? "1" : "—"}
            className={`${controle} w-20`}
          />
          {parametro === "graus" ? "graus" : "s"}
          {a.tipo !== "esperar" && <span className="text-xs">(vazio = sem parar)</span>}
        </span>
      )}
      {parametro === "cor" && (
        <select aria-label="Cor do LED" value={a.valor} onChange={(e) => onChange({ ...a, valor: e.target.value })} className={controle}>
          <option value="">cor…</option>
          {CORES.filter((c) => c !== "preto").map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      )}
      {parametro === "garra" && (
        <select aria-label="Garra" value={a.valor} onChange={(e) => onChange({ ...a, valor: e.target.value })} className={controle}>
          <option value="abrir">abrir</option>
          <option value="fechar">fechar</option>
        </select>
      )}
      {parametro === "texto" && (
        <input
          aria-label="Detalhe da ação"
          value={a.valor}
          onChange={(e) => onChange({ ...a, valor: e.target.value })}
          placeholder={a.tipo === "som" ? "Ex.: bipe" : a.tipo === "mostrar" ? "Ex.: Olá!" : "Descreva a ação"}
          className={`${controle} min-w-40 flex-1`}
        />
      )}
    </div>
  );
}
