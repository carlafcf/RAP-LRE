"use client";

import { useActionState, useState } from "react";
import { excluirConta, type EstadoExclusao } from "./conta";

export function SeusDados({ totalAulas }: { totalAulas: number }) {
  const [aberto, setAberto] = useState(false);
  const [estado, acao, pendente] = useActionState<EstadoExclusao, FormData>(excluirConta, {});

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
      <div>
        <h2 className="text-lg font-bold">Seus dados</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Pela LGPD, você pode baixar uma cópia de tudo que o RAP-LRE guarda sobre você ou excluir sua conta.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <a href="/api/meus-dados" download className="rounded-xl border border-zinc-300 px-4 py-2 text-sm font-semibold hover:border-indigo-400 dark:border-zinc-700">
          ⬇️ Baixar meus dados
        </a>
        {!aberto && (
          <button type="button" onClick={() => setAberto(true)} className="rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:border-red-400 dark:border-red-900 dark:text-red-400">
            Excluir minha conta
          </button>
        )}
      </div>

      {aberto && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            acao(new FormData(e.currentTarget));
          }}
          className="flex flex-col gap-4 rounded-2xl border border-red-200 bg-red-50/60 p-4 text-sm dark:border-red-900 dark:bg-red-950/30"
        >
          <p className="font-bold text-red-900 dark:text-red-200">Excluir sua conta não pode ser desfeito.</p>
          <ul className="list-disc space-y-1 pl-5 text-red-900/90 dark:text-red-200/90">
            <li>Seus dados pessoais, curtidas, execuções, relatos, pastas, rascunhos, propostas e avisos são apagados.</li>
            <li>Seus comentários aparecem como “comentário removido” (as respostas de outros professores continuam).</li>
          </ul>
          {totalAulas > 0 && (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 font-semibold">
                E as suas {totalAulas === 1 ? "aula publicada" : `${totalAulas} aulas publicadas`}?
              </legend>
              <label className="flex cursor-pointer items-start gap-2">
                <input type="radio" name="aulas" value="manter" defaultChecked className="mt-1 accent-indigo-600" />
                <span>
                  <strong>Manter publicadas, sem o meu nome.</strong> Outros professores continuam podendo usá-las.
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-2">
                <input type="radio" name="aulas" value="excluir" className="mt-1 accent-red-600" />
                <span>
                  <strong>Excluir também.</strong> Quem salvou alguma delas em pastas recebe um aviso.
                </span>
              </label>
            </fieldset>
          )}
          <label className="flex flex-col gap-1.5 font-semibold">
            Para confirmar, digite EXCLUIR
            <input
              name="confirmacao"
              autoComplete="off"
              className="w-48 rounded-xl border border-red-300 bg-white px-3.5 py-2 font-normal uppercase outline-none focus:ring-4 focus:ring-red-500/15 dark:border-red-800 dark:bg-zinc-900"
            />
          </label>
          {estado.erro && <p className="font-semibold text-red-700 dark:text-red-300">{estado.erro}</p>}
          <div className="flex gap-2">
            <button disabled={pendente} className="rounded-xl bg-red-600 px-5 py-2.5 font-bold text-white hover:bg-red-700 disabled:opacity-60">
              {pendente ? "Excluindo..." : "Excluir minha conta"}
            </button>
            <button type="button" onClick={() => setAberto(false)} className="rounded-xl px-4 py-2.5 font-semibold text-zinc-600 dark:text-zinc-300">
              Cancelar
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
