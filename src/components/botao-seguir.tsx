"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { alternarSeguir } from "@/app/(site)/professores/actions";

export function BotaoSeguir({
  professorId,
  seguindo,
  logado,
  claro,
}: {
  professorId: string;
  seguindo: boolean;
  logado: boolean;
  /** Para fundo claro (listas), em vez do cabeçalho colorido do perfil. */
  claro?: boolean;
}) {
  const caminho = usePathname();
  const [, iniciar] = useTransition();
  const [estado, aplicar] = useOptimistic(seguindo, (_: boolean, novo: boolean) => novo);
  const estilo = claro
    ? estado
      ? "border border-zinc-300 text-zinc-700 hover:border-red-400 hover:text-red-700 dark:border-zinc-700 dark:text-zinc-200"
      : "bg-indigo-600 text-white hover:bg-indigo-700"
    : estado
    ? "bg-white/15 text-white ring-1 ring-white/40 hover:bg-white/25"
    : "bg-white text-indigo-700 shadow-lg hover:bg-indigo-50";

  if (!logado) {
    return (
      <Link href={`/entrar?voltar=${encodeURIComponent(caminho)}`} className={`rounded-xl px-5 py-2.5 text-sm font-bold ${estilo}`}>
        + Seguir
      </Link>
    );
  }
  return (
    <button
      type="button"
      aria-pressed={estado}
      onClick={() =>
        iniciar(async () => {
          aplicar(!estado);
          await alternarSeguir(professorId, !estado);
        })
      }
      className={`rounded-xl px-5 py-2.5 text-sm font-bold transition hover:-translate-y-0.5 ${estilo}`}
      title={estado ? "Deixar de seguir" : "Receber aviso quando publicar aulas novas"}
    >
      {estado ? "✓ Seguindo" : "+ Seguir"}
    </button>
  );
}
