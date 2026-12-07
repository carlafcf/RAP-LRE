"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { criarPastaFormulario, excluirPasta, mudarVisibilidadePasta, renomearPasta } from "./actions";

export function NovaPasta() {
  const [estado, acao, pendente] = useActionState<{ erro?: string; ok?: number }, FormData>(criarPastaFormulario, {});
  const form = useRef<HTMLFormElement>(null);
  const ultimoOk = useRef(estado.ok);
  useEffect(() => {
    if (estado.ok && estado.ok !== ultimoOk.current) {
      ultimoOk.current = estado.ok;
      form.current?.reset();
    }
  }, [estado.ok]);
  return (
    <form ref={form} action={acao} className="flex flex-col gap-2 sm:flex-row sm:items-start">
      <div className="flex flex-1 flex-col gap-1">
        <input
          name="nome"
          required
          maxLength={60}
          placeholder="Nome da nova pasta (ex.: 8º ano, Feira de ciências)"
          aria-label="Nome da nova pasta"
          className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 dark:border-zinc-700 dark:bg-zinc-900"
        />
        {estado.erro && <p className="text-xs text-red-600">{estado.erro}</p>}
      </div>
      <select
        name="visibilidade"
        defaultValue="publica"
        aria-label="Quem pode ver a pasta"
        className="rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 dark:border-zinc-700 dark:bg-zinc-900"
      >
        <option value="publica">🌐 Pública: aparece no meu perfil</option>
        <option value="privada">🔒 Privada: só eu vejo</option>
      </select>
      <button disabled={pendente} className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60">
        + Criar pasta
      </button>
    </form>
  );
}

/** Renomear, mudar entre pública e privada e excluir a pasta (na página dela). */
export function GerirPasta({ pastaId, nome, publica }: { pastaId: string; nome: string; publica: boolean }) {
  const [editando, setEditando] = useState(false);
  if (editando) {
    return (
      <form action={async (f) => { await renomearPasta(f); setEditando(false); }} className="flex flex-wrap gap-2">
        <input type="hidden" name="pastaId" value={pastaId} />
        <input
          name="nome"
          defaultValue={nome}
          required
          maxLength={60}
          autoFocus
          aria-label="Novo nome da pasta"
          className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-900"
        />
        <button className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white">Salvar</button>
        <button type="button" onClick={() => setEditando(false)} className="rounded-xl px-3 py-2 text-sm font-semibold text-zinc-500">
          Cancelar
        </button>
      </form>
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      <form action={mudarVisibilidadePasta}>
        <input type="hidden" name="pastaId" value={pastaId} />
        <input type="hidden" name="publica" value={publica ? "" : "1"} />
        <button className="rounded-xl border border-zinc-200 px-3.5 py-2 text-sm font-semibold hover:border-indigo-400 dark:border-zinc-700">
          {publica ? "🔒 Tornar privada" : "🌐 Tornar pública"}
        </button>
      </form>
      <button type="button" onClick={() => setEditando(true)} className="rounded-xl border border-zinc-200 px-3.5 py-2 text-sm font-semibold hover:border-indigo-400 dark:border-zinc-700">
        ✏️ Renomear
      </button>
      <form
        action={excluirPasta}
        onSubmit={(e) => {
          if (!confirm(`Excluir a pasta "${nome}"? As aulas não são apagadas, só saem desta pasta.`)) e.preventDefault();
        }}
      >
        <input type="hidden" name="pastaId" value={pastaId} />
        <button className="rounded-xl border border-zinc-200 px-3.5 py-2 text-sm font-semibold text-red-700 hover:border-red-400 dark:border-zinc-700 dark:text-red-400">
          🗑️ Excluir pasta
        </button>
      </form>
    </div>
  );
}
