"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { alternarAulaNaPasta, criarPasta, listarPastasDaAula } from "@/app/(site)/pastas/actions";
import type { PastaParaAula } from "@/lib/pastas";

/** Botão 🔖 "Salvar": abre a lista de pastas do professor para colocar/tirar a aula, ou criar uma pasta nova. */
export function BotaoSalvar({
  aulaId,
  salva: salvaInicial,
  logado,
  grande = false,
}: {
  aulaId: string;
  salva: boolean;
  logado: boolean;
  grande?: boolean;
}) {
  const caminho = usePathname();
  const [aberto, setAberto] = useState(false);
  const [pastas, setPastas] = useState<PastaParaAula[] | null>(null);
  const [salva, setSalva] = useState(salvaInicial);
  const [nova, setNova] = useState("");
  const [erro, setErro] = useState<string>();
  const [criando, setCriando] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);

  // Fecha ao clicar fora ou apertar Esc.
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => {
      if (!caixa.current?.contains(e.target as Node)) setAberto(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto]);

  async function abrir() {
    if (aberto) return setAberto(false);
    setAberto(true);
    setErro(undefined);
    const lista = await listarPastasDaAula(aulaId);
    if (lista) setPastas(lista);
  }

  async function alternar(p: PastaParaAula) {
    const colocar = !p.contem;
    const atualizada = (pastas ?? []).map((x) =>
      x.id === p.id ? { ...x, contem: colocar, total: x.total + (colocar ? 1 : -1) } : x,
    );
    setPastas(atualizada);
    setSalva(atualizada.some((x) => x.contem));
    const r = await alternarAulaNaPasta(p.id, aulaId, colocar);
    if (!r.ok) {
      setPastas(pastas);
      setSalva(Boolean(pastas?.some((x) => x.contem)));
      setErro("Não foi possível salvar. Tente de novo.");
    }
  }

  async function criar() {
    if (!nova.trim()) return;
    setCriando(true);
    const r = await criarPasta(nova, aulaId);
    setCriando(false);
    if (r.erro || !r.pasta) return setErro(r.erro);
    setPastas([...(pastas ?? []), r.pasta]);
    setSalva(true);
    setNova("");
    setErro(undefined);
  }

  const base = grande
    ? "flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:-translate-y-0.5"
    : "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition";
  const cores = salva
    ? "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300"
    : "border-zinc-200 text-zinc-600 hover:border-indigo-300 hover:text-indigo-700 dark:border-zinc-700 dark:text-zinc-300";
  const icone = (
    <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true" fill={salva ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
      <path d="M6 3h12v18l-6-4.5L6 21z" />
    </svg>
  );

  if (!logado) {
    return (
      <Link href={`/entrar?voltar=${encodeURIComponent(caminho)}`} title="Entre para salvar em suas pastas" className={`${base} ${cores}`}>
        {icone}
        {grande && "Salvar"}
      </Link>
    );
  }

  return (
    <div ref={caixa} className="relative">
      <button
        type="button"
        onClick={abrir}
        aria-expanded={aberto}
        aria-haspopup="dialog"
        title={salva ? "Salva nas suas pastas" : "Salvar em uma pasta"}
        className={`${base} ${cores}`}
      >
        {icone}
        {grande && (salva ? "Salva" : "Salvar")}
      </button>

      {aberto && (
        <div
          role="dialog"
          aria-label="Salvar em pastas"
          className={`absolute z-30 w-72 rounded-2xl border border-zinc-200 bg-white p-3 text-left text-sm shadow-2xl dark:border-zinc-700 dark:bg-zinc-900 ${
            grande ? "left-0 top-full mt-2" : "bottom-full right-0 mb-2"
          }`}
        >
          <p className="mb-2 px-1 text-xs font-bold uppercase tracking-wide text-zinc-500">Salvar em</p>
          {pastas === null ? (
            <p className="px-1 py-2 text-zinc-500">Carregando pastas...</p>
          ) : (
            <ul className="flex max-h-56 flex-col overflow-y-auto">
              {pastas.map((p) => (
                <li key={p.id}>
                  <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800">
                    <input type="checkbox" checked={p.contem} onChange={() => alternar(p)} className="h-4 w-4 accent-indigo-600" />
                    <span className="flex-1 truncate font-medium">{p.nome}</span>
                    <span className="text-xs tabular-nums text-zinc-400">{p.total}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-2 flex gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
            <input
              value={nova}
              onChange={(e) => setNova(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  criar();
                }
              }}
              maxLength={60}
              placeholder="Nova pasta..."
              aria-label="Nome da nova pasta"
              className="min-w-0 flex-1 rounded-lg border border-zinc-200 bg-transparent px-2.5 py-1.5 text-sm outline-none focus:border-indigo-500 dark:border-zinc-700"
            />
            <button
              type="button"
              onClick={criar}
              disabled={criando || !nova.trim()}
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
            >
              Criar
            </button>
          </div>
          {erro && <p className="mt-2 px-1 text-xs text-red-600">{erro}</p>}
          <Link href="/pastas" className="mt-2 block px-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
            Ver minhas pastas →
          </Link>
        </div>
      )}
    </div>
  );
}
