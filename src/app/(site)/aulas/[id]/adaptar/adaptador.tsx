"use client";

import { useActionState, useState } from "react";
import { AssistenteAula, type Rascunho } from "@/components/assistente-aula";
import type { ModoUpload } from "@/components/upload";
import type { DisciplinaComConteudos } from "@/lib/aulas";
import { ETAPAS } from "@/lib/anos-escolares";
import { IA_ATIVA } from "@/lib/recursos";
import { adaptarComIa, type EstadoAdaptacaoIa } from "./actions";

const campo =
  "w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm font-normal outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 dark:border-zinc-700 dark:bg-zinc-900";

/** Adaptação manual (cópia do plano) com a opção de pedir à IA para reescrever a aula para outra realidade. */
export function Adaptador({
  origemId,
  dadosIniciais,
  disciplinas,
  modoUpload,
  sugestoes,
  midiaHerdada,
}: {
  midiaHerdada: string[];
  origemId: string;
  dadosIniciais: Rascunho;
  disciplinas: DisciplinaComConteudos[];
  modoUpload: ModoUpload;
  sugestoes: { kits: string[]; linguagens: string[] };
}) {
  const [aberto, setAberto] = useState(false);
  const [estado, acao, pendente] = useActionState<EstadoAdaptacaoIa, FormData>(adaptarComIa, {});
  const r = estado.rascunho;
  // O rascunho da IA substitui o texto da cópia; fotos e vídeos copiados da original continuam.
  const dados: Rascunho = r
    ? {
        ...dadosIniciais,
        titulo: r.titulo ?? dadosIniciais.titulo,
        objetivo: r.objetivo ?? "",
        contextualizacao: r.contextualizacao ?? "",
        descricaoAtividade: r.descricaoAtividade ?? "",
        disciplinaIds: r.disciplinaIds ?? dadosIniciais.disciplinaIds,
        conteudoIds: r.conteudoIds ?? dadosIniciais.conteudoIds,
        kits: r.kits ?? [],
        componentesRobo: r.componentesRobo ?? [],
        materiais: r.materiais ?? [],
        linguagem: r.linguagem ?? "",
        anosEscolares: r.anosEscolares ?? [],
        duracaoMinutos: r.duracaoMinutos ? String(r.duracaoMinutos) : "",
        alunosPorKit: r.alunosPorKit ? String(r.alunosPorKit) : "",
        competicoes: r.competicoes ?? dadosIniciais.competicoes,
        // Código e manual da original podem não servir para o novo kit/linguagem.
        codigo: { url: "" },
        codigoTexto: "",
        codigoIa: false,
        manual: { url: "" },
      }
    : dadosIniciais;

  return (
    <div className="flex flex-col gap-8">
      <div className="rounded-2xl border border-fuchsia-200 bg-gradient-to-br from-fuchsia-50 to-indigo-50 p-4 sm:p-5 dark:border-fuchsia-900 dark:from-fuchsia-950/30 dark:to-indigo-950/30">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-bold">✨ Adaptar com IA</p>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {IA_ATIVA
                ? "Diga o que é diferente na sua realidade e a IA reescreve a aula. Você revisa tudo antes de publicar."
                : "Em breve: a IA vai reescrever a aula para a sua realidade. Por enquanto, adapte a cópia abaixo."}
            </p>
          </div>
          {!aberto && (
            <button
              type="button"
              onClick={() => setAberto(true)}
              disabled={!IA_ATIVA}
              title={IA_ATIVA ? undefined : "Em breve"}
              className="rounded-xl bg-fuchsia-600 px-4 py-2 text-sm font-bold text-white hover:bg-fuchsia-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-fuchsia-600"
            >
              {IA_ATIVA ? "Usar a IA" : "Usar a IA (em breve)"}
            </button>
          )}
        </div>
        {aberto && IA_ATIVA && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              acao(new FormData(e.currentTarget));
            }}
            className="mt-4 grid gap-3 sm:grid-cols-2"
          >
            <input type="hidden" name="aulaId" value={origemId} />
            <label className="flex flex-col gap-1 text-sm font-semibold">
              Kit ou controlador que você tem
              <input name="kits" placeholder="Ex.: micro:bit, Arduino com sucata" className={campo} />
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold">
              Linguagem de programação
              <input name="linguagem" placeholder="Ex.: MakeCode (blocos), Python" className={campo} />
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold">
              Turma
              <select name="ano" defaultValue="" className={campo}>
                <option value="">Mesma da original</option>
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
            <label className="flex flex-col gap-1 text-sm font-semibold">
              Tempo disponível (minutos)
              <input name="duracao" type="number" min={10} max={600} placeholder="Ex.: 50" className={campo} />
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold sm:col-span-2">
              Algo mais?
              <textarea name="observacoes" rows={2} placeholder="Ex.: só tenho 3 kits para 30 alunos; turma nunca programou." className={campo} />
            </label>
            {estado.erro && <p className="text-sm text-red-600 sm:col-span-2">{estado.erro}</p>}
            <div className="flex gap-2 sm:col-span-2">
              <button disabled={pendente} className="rounded-xl bg-fuchsia-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-fuchsia-700 disabled:opacity-60">
                {pendente ? "A IA está adaptando... (pode levar um minuto)" : r ? "Gerar outra adaptação" : "Adaptar com IA"}
              </button>
              <button type="button" onClick={() => setAberto(false)} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-zinc-500">
                Fechar
              </button>
            </div>
          </form>
        )}
        {r && (
          <p className="mt-3 rounded-xl bg-white/70 px-3 py-2 text-sm dark:bg-zinc-900/60">
            ✅ Rascunho adaptado pela IA abaixo. Revise cada etapa, adicione fotos, manual e código da sua versão e publique.
          </p>
        )}
      </div>

      <AssistenteAula
        key={estado.vez ?? "copia"}
        disciplinas={disciplinas}
        modoUpload={modoUpload}
        sugestoes={sugestoes}
        adaptacao={{ origemId, dados }}
        midiaHerdada={midiaHerdada}
      />
    </div>
  );
}
