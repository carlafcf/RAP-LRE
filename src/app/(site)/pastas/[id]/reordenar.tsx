"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { reordenarPasta } from "../actions";

type Item = { id: string; titulo: string; foto: string | null; bloqueada: boolean };

/**
 * Mostra as aulas da pasta (children) e, no modo "Reordenar", uma lista para mudar a ordem
 * arrastando ou com os botões ↑ ↓ (que funcionam bem no celular e no teclado).
 */
export function ReordenarPasta({ pastaId, itens, children }: { pastaId: string; itens: Item[]; children: React.ReactNode }) {
  const router = useRouter();
  const [editando, setEditando] = useState(false);
  const [lista, setLista] = useState(itens);
  const [arrastando, setArrastando] = useState<number | null>(null);
  const [erro, setErro] = useState<string>();
  const [salvando, iniciar] = useTransition();

  const mover = (de: number, para: number) => {
    if (para < 0 || para >= lista.length || de === para) return;
    const nova = [...lista];
    const [item] = nova.splice(de, 1);
    nova.splice(para, 0, item);
    setLista(nova);
  };

  function salvar() {
    setErro(undefined);
    iniciar(async () => {
      const r = await reordenarPasta(pastaId, lista.map((i) => i.id));
      if (!r.ok) {
        setErro("Não foi possível salvar a ordem. Recarregue a página e tente de novo.");
        return;
      }
      setEditando(false);
      router.refresh();
    });
  }

  if (itens.length < 2) return <>{children}</>;

  if (!editando) {
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-indigo-50 px-4 py-3 text-sm dark:bg-indigo-950/40">
          <span>As aulas estão numeradas na ordem da pasta. Organize na sequência em que vai usá-las com a turma.</span>
          <button
            type="button"
            onClick={() => {
              setLista(itens);
              setEditando(true);
            }}
            className="rounded-xl bg-indigo-600 px-4 py-2 font-bold text-white hover:bg-indigo-700"
          >
            ↕️ Reordenar aulas
          </button>
        </div>
        {children}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Arraste as aulas ou use as setas para colocá-las na ordem que você quer. Depois, clique em <strong>Salvar ordem</strong>.
      </p>
      <ol className="flex flex-col gap-2">
        {lista.map((item, i) => (
          <li
            key={item.id}
            draggable
            onDragStart={() => setArrastando(i)}
            onDragOver={(e) => {
              e.preventDefault();
              if (arrastando !== null && arrastando !== i) {
                mover(arrastando, i);
                setArrastando(i);
              }
            }}
            onDragEnd={() => setArrastando(null)}
            className={`flex items-center gap-3 rounded-2xl border bg-white p-2.5 pr-3 transition dark:bg-zinc-900 ${
              arrastando === i ? "border-indigo-500 opacity-60 shadow-lg" : "border-zinc-200 dark:border-zinc-800"
            }`}
          >
            <span className="cursor-grab select-none px-1 text-lg text-zinc-400 active:cursor-grabbing" aria-hidden="true" title="Arraste">
              ⠿
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">
              {i + 1}
            </span>
            {item.foto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.foto} alt="" className="hidden h-12 w-16 shrink-0 rounded-lg object-cover sm:block" />
            ) : (
              <span className="hidden h-12 w-16 shrink-0 rounded-lg bg-gradient-to-br from-indigo-400 to-fuchsia-400 sm:block" aria-hidden="true" />
            )}
            <span className={`flex-1 font-semibold ${item.bloqueada ? "text-zinc-400 line-through" : ""}`}>
              {item.titulo}
              {item.bloqueada && <span className="ml-2 text-xs font-normal no-underline">(indisponível)</span>}
            </span>
            <span className="flex gap-1">
              <button
                type="button"
                onClick={() => mover(i, i - 1)}
                disabled={i === 0}
                aria-label={`Subir "${item.titulo}"`}
                className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-sm font-bold hover:border-indigo-400 disabled:opacity-30 dark:border-zinc-700"
              >
                ↑
              </button>
              <button
                type="button"
                onClick={() => mover(i, i + 1)}
                disabled={i === lista.length - 1}
                aria-label={`Descer "${item.titulo}"`}
                className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-sm font-bold hover:border-indigo-400 disabled:opacity-30 dark:border-zinc-700"
              >
                ↓
              </button>
            </span>
          </li>
        ))}
      </ol>
      {erro && <p className="text-sm text-red-600">{erro}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={salvar}
          disabled={salvando}
          className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {salvando ? "Salvando..." : "Salvar ordem"}
        </button>
        <button type="button" onClick={() => setEditando(false)} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-zinc-500">
          Cancelar
        </button>
      </div>
    </div>
  );
}
