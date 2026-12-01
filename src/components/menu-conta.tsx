"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** Menu suspenso da conta (nome do professor). Fecha ao clicar fora, com Esc ou ao navegar. */
export function MenuConta({ nome, alerta, children }: { nome: string; alerta: boolean; children: React.ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const caminho = usePathname();
  const [caminhoAberto, setCaminhoAberto] = useState(caminho);
  // Navegou para outra página: fecha o menu.
  if (aberto && caminho !== caminhoAberto) {
    setAberto(false);
    setCaminhoAberto(caminho);
  }

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => !caixa.current?.contains(e.target as Node) && setAberto(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto]);

  return (
    <div ref={caixa} className="relative">
      <button
        type="button"
        aria-expanded={aberto}
        aria-haspopup="menu"
        onClick={() => {
          setAberto(!aberto);
          setCaminhoAberto(caminho);
        }}
        className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2.5 text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
      >
        <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
          {nome.charAt(0).toUpperCase()}
          {alerta && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-rose-500 dark:border-zinc-950" />}
        </span>
        <span className="hidden max-w-32 truncate sm:inline">{nome.split(" ")[0]}</span>
        <span aria-hidden="true" className="text-xs">▾</span>
      </button>
      {aberto && (
        <div role="menu" className="absolute right-0 top-full z-40 mt-2 flex w-56 flex-col rounded-2xl border border-zinc-200 bg-white p-1.5 text-sm shadow-2xl dark:border-zinc-700 dark:bg-zinc-900">
          {children}
        </div>
      )}
    </div>
  );
}
