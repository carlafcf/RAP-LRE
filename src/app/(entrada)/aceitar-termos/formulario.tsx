"use client";

import { useActionState } from "react";
import { estiloBotaoEntrada } from "@/components/cartao-entrada";
import { aceitarTermos } from "./actions";

export function FormularioTermos({ voltar }: { voltar: string }) {
  const [estado, acao, pendente] = useActionState<{ erro?: string }, FormData>(aceitarTermos, {});
  return (
    <form action={acao} className="flex flex-col gap-4">
      <input type="hidden" name="voltar" value={voltar} />
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--borda-entrada)] p-4 text-sm">
        <input type="checkbox" name="aceito" required className="mt-0.5 h-4 w-4 accent-indigo-600" />
        <span>
          Li e aceito os{" "}
          <a href="/termos" target="_blank" className="font-semibold text-indigo-600 underline dark:text-indigo-400">
            termos de uso e a política de privacidade
          </a>
          .
        </span>
      </label>
      {estado.erro && <p role="alert" className="text-sm text-red-600">{estado.erro}</p>}
      <button disabled={pendente} className={estiloBotaoEntrada}>
        {pendente ? "Salvando..." : "Aceitar e continuar"}
      </button>
    </form>
  );
}
