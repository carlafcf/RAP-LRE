"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActionState, useState } from "react";
import { denunciar, type EstadoDenuncia } from "@/app/(site)/aulas/denuncias";
import { MOTIVOS_DENUNCIA } from "@/lib/motivos-denuncia";

/** "Encontrou um problema?" → formulário de denúncia para a administração. */
export function Denunciar({ aulaId, logado, jaDenunciou }: { aulaId: string; logado: boolean; jaDenunciou: boolean }) {
  const caminho = usePathname();
  const [aberto, setAberto] = useState(false);
  const [estado, acao, pendente] = useActionState<EstadoDenuncia, FormData>(denunciar, {});

  if (jaDenunciou || estado.ok) {
    return (
      <p className="text-sm text-zinc-500">
        🛡️ Você denunciou esta aula. A administração vai analisar e você recebe um aviso quando isso acontecer.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-zinc-500">
        Encontrou algum problema nesta aula?{" "}
        {logado ? (
          <button type="button" onClick={() => setAberto(!aberto)} aria-expanded={aberto} className="font-semibold text-zinc-700 underline hover:text-red-700 dark:text-zinc-300">
            ⚑ Denunciar
          </button>
        ) : (
          <Link href={`/entrar?voltar=${encodeURIComponent(caminho)}`} className="font-semibold underline">
            Entre para denunciar
          </Link>
        )}
      </p>
      {aberto && (
        <form action={acao} className="flex flex-col gap-3 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
          <input type="hidden" name="aulaId" value={aulaId} />
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-bold">Qual é o problema?</legend>
            {Object.entries(MOTIVOS_DENUNCIA).map(([valor, rotulo]) => (
              <label key={valor} className="flex cursor-pointer items-center gap-2 text-sm">
                <input type="radio" name="motivo" value={valor} required className="accent-indigo-600" />
                {rotulo}
              </label>
            ))}
          </fieldset>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Detalhes (opcional, obrigatório em “Outro motivo”)
            <textarea
              name="descricao"
              rows={3}
              maxLength={1000}
              placeholder="Ex.: a foto 2 mostra o rosto de um aluno."
              className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm font-normal outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-900"
            />
          </label>
          <p className="text-xs text-zinc-500">A denúncia é enviada só para a administração; o autor não vê quem denunciou.</p>
          {estado.erro && <p className="text-sm text-red-600">{estado.erro}</p>}
          <div className="flex gap-2">
            <button disabled={pendente} className="rounded-xl bg-zinc-900 px-4 py-2 text-sm font-bold text-white hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900">
              {pendente ? "Enviando..." : "Enviar denúncia"}
            </button>
            <button type="button" onClick={() => setAberto(false)} className="rounded-xl px-4 py-2 text-sm font-semibold text-zinc-500">
              Cancelar
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
