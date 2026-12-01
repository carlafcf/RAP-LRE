"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { alternarInteracao, type Interacao } from "@/app/(site)/aulas/interacoes";

type Estado = { curtidas: number; execucoes: number; curti: boolean; executei: boolean };

/** Botões "Gostei" e "Já executei", com atualização imediata na tela. */
export function BotoesInteracao({
  aulaId,
  inicial,
  logado,
  grande = false,
}: {
  aulaId: string;
  inicial: Estado;
  logado: boolean;
  grande?: boolean;
}) {
  const caminho = usePathname();
  const [, iniciar] = useTransition();
  const [estado, aplicar] = useOptimistic(inicial, (e: Estado, tipo: Interacao) =>
    tipo === "curtida"
      ? { ...e, curti: !e.curti, curtidas: e.curtidas + (e.curti ? -1 : 1) }
      : { ...e, executei: !e.executei, execucoes: e.execucoes + (e.executei ? -1 : 1) },
  );

  function alternar(tipo: Interacao) {
    const ligar = tipo === "curtida" ? !estado.curti : !estado.executei;
    iniciar(async () => {
      aplicar(tipo);
      await alternarInteracao(aulaId, tipo, ligar);
    });
  }

  const base = grande
    ? "flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:-translate-y-0.5"
    : "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition";

  const botoes = [
    {
      tipo: "curtida" as const,
      ativo: estado.curti,
      n: estado.curtidas,
      rotulo: grande ? (estado.curti ? "Você gostou" : "Gostei") : null,
      titulo: estado.curti ? "Remover curtida" : "Gostei desta aula",
      cores: estado.curti
        ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300"
        : "border-zinc-200 text-zinc-600 hover:border-rose-300 hover:text-rose-600 dark:border-zinc-700 dark:text-zinc-300",
      icone: <Coracao cheio={estado.curti} />,
    },
    {
      tipo: "execucao" as const,
      ativo: estado.executei,
      n: estado.execucoes,
      rotulo: grande ? (estado.executei ? "Você já executou" : "Já executei") : null,
      titulo: estado.executei ? "Desmarcar execução" : "Marcar que já executei esta aula",
      cores: estado.executei
        ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300"
        : "border-zinc-200 text-zinc-600 hover:border-emerald-300 hover:text-emerald-700 dark:border-zinc-700 dark:text-zinc-300",
      icone: <Check ativo={estado.executei} />,
    },
  ];

  return (
    <div className="flex items-center gap-2">
      {botoes.map((b) =>
        logado ? (
          <button
            key={b.tipo}
            type="button"
            aria-pressed={b.ativo}
            title={b.titulo}
            onClick={() => alternar(b.tipo)}
            className={`${base} ${b.cores}`}
          >
            {b.icone}
            {b.rotulo && <span>{b.rotulo}</span>}
            <span className="tabular-nums" aria-label={b.tipo === "curtida" ? "curtidas" : "execuções"}>
              {b.n}
            </span>
          </button>
        ) : (
          <Link
            key={b.tipo}
            href={`/entrar?voltar=${encodeURIComponent(caminho)}`}
            title="Entre para curtir ou marcar como executada"
            className={`${base} ${b.cores}`}
          >
            {b.icone}
            {b.rotulo && <span>{b.rotulo}</span>}
            <span className="tabular-nums">{b.n}</span>
          </Link>
        ),
      )}
    </div>
  );
}

function Coracao({ cheio }: { cheio: boolean }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true" fill={cheio ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2.2">
      <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.8 4.5c2.2 0 3.6 1.2 5.2 3.1 1.6-1.9 3-3.1 5.2-3.1 3.8 0 5.9 3.9 4.4 7.3C19.5 16.4 12 21 12 21z" strokeLinejoin="round" />
    </svg>
  );
}

function Check({ ativo }: { ativo: boolean }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill={ativo ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2.2" />
      <path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke={ativo ? "white" : "currentColor"} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
