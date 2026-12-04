"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { apagarRelato, salvarRelato, type EstadoRelato } from "@/app/(site)/aulas/relatos";
import { ETAPAS, rotuloAno } from "@/lib/anos-escolares";
import type { RelatoVisivel } from "@/lib/relatos";

const ROTULO_DIFICULDADE = {
  FACIL: "Mais fácil que o esperado",
  ADEQUADA: "Na medida certa",
  DIFICIL: "Mais difícil que o esperado",
} as const;
const COR_DIFICULDADE = {
  FACIL: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200",
  ADEQUADA: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  DIFICIL: "bg-orange-100 text-orange-900 dark:bg-orange-950 dark:text-orange-200",
} as const;

const campo =
  "w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 dark:border-zinc-700 dark:bg-zinc-900";

type Resumo = { duracaoMedia: number | null; dificuldades: Record<keyof typeof ROTULO_DIFICULDADE, number>; anos: string[] };

export function Relatos({
  aulaId,
  execucoes,
  relatos,
  resumo,
  duracaoPrevista,
  leitor,
  souAutor,
}: {
  aulaId: string;
  execucoes: number;
  relatos: RelatoVisivel[];
  resumo: Resumo;
  duracaoPrevista: number | null;
  leitor: { id: string } | null;
  souAutor: boolean;
}) {
  const caminho = usePathname();
  const meu = leitor ? relatos.find((r) => r.usuarioId === leitor.id) : undefined;
  const [aberto, setAberto] = useState(false);
  const totalDif = Object.values(resumo.dificuldades).reduce((a, b) => a + b, 0);

  return (
    <section id="relatos" className="flex scroll-mt-6 flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight">
            Relatos de execução <span className="text-zinc-400">({relatos.length})</span>
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {execucoes > 0
              ? `${execucoes} ${execucoes === 1 ? "professor executou" : "professores executaram"} esta aula. Veja como foi nas turmas.`
              : "Ninguém registrou a execução desta aula ainda."}
          </p>
        </div>
        {!souAutor &&
          (leitor ? (
            !aberto && (
              <button type="button" onClick={() => setAberto(true)} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700">
                {meu ? "✏️ Editar meu relato" : "📝 Já apliquei: contar como foi"}
              </button>
            )
          ) : (
            <Link href={`/entrar?voltar=${encodeURIComponent(caminho + "#relatos")}`} className="text-sm font-semibold text-indigo-600 underline dark:text-indigo-400">
              Entre para contar como foi na sua turma
            </Link>
          ))}
      </div>

      {relatos.length > 0 && (
        <dl className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
            <dt className="text-xs font-bold uppercase tracking-wide text-zinc-500">Tempo real (média)</dt>
            <dd className="text-2xl font-extrabold">
              {resumo.duracaoMedia ? `${resumo.duracaoMedia} min` : "—"}
              {resumo.duracaoMedia && duracaoPrevista && (
                <span className="ml-2 text-sm font-normal text-zinc-500">previsto: {duracaoPrevista} min</span>
              )}
            </dd>
          </div>
          <div className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
            <dt className="text-xs font-bold uppercase tracking-wide text-zinc-500">Dificuldade para a turma</dt>
            <dd className="mt-1 flex flex-col gap-1 text-sm">
              {totalDif === 0
                ? "—"
                : (Object.keys(ROTULO_DIFICULDADE) as (keyof typeof ROTULO_DIFICULDADE)[])
                    .filter((d) => resumo.dificuldades[d])
                    .map((d) => (
                      <span key={d} className="flex items-center gap-2">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${COR_DIFICULDADE[d]}`}>{ROTULO_DIFICULDADE[d]}</span>
                        <span className="tabular-nums text-zinc-500">{resumo.dificuldades[d]}</span>
                      </span>
                    ))}
            </dd>
          </div>
          <div className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
            <dt className="text-xs font-bold uppercase tracking-wide text-zinc-500">Aplicada em</dt>
            <dd className="mt-1 text-sm">{resumo.anos.length ? resumo.anos.map(rotuloAno).join(", ") : "—"}</dd>
          </div>
        </dl>
      )}

      {aberto && leitor && <FormularioRelato aulaId={aulaId} meu={meu} aoTerminar={() => setAberto(false)} />}

      {relatos.length > 0 && (
        <ul className="flex flex-col gap-3">
          {relatos.map((r) => (
            <li key={r.usuarioId} className="flex flex-col gap-2 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                <Link href={`/professores/${r.usuarioId}`} className="font-bold hover:underline">
                  {r.nome}
                </Link>
                {r.cidade && <span className="text-xs text-zinc-500">{r.cidade}/{r.estado}</span>}
                <span className="text-xs text-zinc-500">· {r.quando}</span>
              </div>
              <div className="flex flex-wrap gap-1.5 text-xs">
                {r.anoEscolar && <span className="rounded-full bg-indigo-100 px-2 py-0.5 font-semibold text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200">{rotuloAno(r.anoEscolar)}</span>}
                {r.duracaoReal && <span className="rounded-full bg-zinc-100 px-2 py-0.5 font-semibold dark:bg-zinc-800">⏱ {r.duracaoReal} min</span>}
                {r.dificuldade && <span className={`rounded-full px-2 py-0.5 font-semibold ${COR_DIFICULDADE[r.dificuldade]}`}>{ROTULO_DIFICULDADE[r.dificuldade]}</span>}
              </div>
              {r.relato && <p className="whitespace-pre-wrap text-sm leading-relaxed">{r.relato}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function FormularioRelato({ aulaId, meu, aoTerminar }: { aulaId: string; meu?: RelatoVisivel; aoTerminar: () => void }) {
  const [estado, acao, pendente] = useActionState<EstadoRelato, FormData>(salvarRelato, {});
  const ultimoOk = useRef(estado.ok);
  useEffect(() => {
    if (estado.ok && estado.ok !== ultimoOk.current) {
      ultimoOk.current = estado.ok;
      aoTerminar();
    }
  }, [estado.ok, aoTerminar]);

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 sm:p-5 dark:border-emerald-900 dark:bg-emerald-950/20">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          acao(new FormData(e.currentTarget));
        }}
        className="flex flex-col gap-4"
      >
        <input type="hidden" name="aulaId" value={aulaId} />
        <p className="text-sm font-bold">Como foi a aula na sua turma?</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Em qual ano?
            <select name="anoEscolar" defaultValue={meu?.anoEscolar ?? ""} className={campo}>
              <option value="">Não informar</option>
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
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Quanto tempo levou de verdade? (minutos)
            <input name="duracaoReal" type="number" min={5} max={600} defaultValue={meu?.duracaoReal ?? ""} placeholder="Ex.: 80" className={campo} />
          </label>
        </div>
        <fieldset className="flex flex-col gap-2 text-sm">
          <legend className="mb-1 font-semibold">E a dificuldade para a turma?</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(ROTULO_DIFICULDADE) as (keyof typeof ROTULO_DIFICULDADE)[]).map((d) => (
              <label key={d} className="flex cursor-pointer items-center gap-2 rounded-full border border-zinc-300 bg-white px-3 py-1.5 has-[:checked]:border-emerald-600 has-[:checked]:bg-emerald-600 has-[:checked]:text-white dark:border-zinc-700 dark:bg-zinc-900">
                <input type="radio" name="dificuldade" value={d} defaultChecked={meu?.dificuldade === d} className="sr-only" />
                {ROTULO_DIFICULDADE[d]}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Conte como foi
          <textarea
            name="relato"
            rows={4}
            maxLength={3000}
            defaultValue={meu?.relato ?? ""}
            placeholder="O que funcionou bem? O que você mudaria? Alguma dica para quem vai aplicar?"
            className={`${campo} font-normal`}
          />
        </label>
        {estado.erro && <p className="text-sm text-red-600">{estado.erro}</p>}
        <div className="flex flex-wrap gap-2">
          <button disabled={pendente} className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60">
            {pendente ? "Salvando..." : meu ? "Salvar relato" : "Publicar relato"}
          </button>
          <button type="button" onClick={aoTerminar} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-zinc-500">
            Cancelar
          </button>
        </div>
      </form>
      {meu && (
        <form action={apagarRelato} onSubmit={(e) => !confirm("Apagar seu relato? A aula continua marcada como executada.") && e.preventDefault()}>
          <input type="hidden" name="aulaId" value={aulaId} />
          <button className="text-xs font-semibold text-zinc-500 hover:text-red-600">Apagar meu relato</button>
        </form>
      )}
    </div>
  );
}
