"use client";

import { useActionState } from "react";
import { decidir, type EstadoDecisao } from "./actions";
import { estiloCampo } from "@/components/ui";

export function FormularioDecisao({ tipo, id }: { tipo: "disciplina" | "conteudo"; id: string }) {
  const [estado, acao, pendente] = useActionState<EstadoDecisao, FormData>(decidir, {});
  return (
    <form action={acao} className="flex flex-col gap-2">
      <input type="hidden" name="tipo" value={tipo} />
      <input type="hidden" name="id" value={id} />
      <input name="motivo" placeholder="Motivo (obrigatório para recusar)" className={estiloCampo} />
      <div className="flex gap-2">
        <button
          name="decisao"
          value="aprovar"
          disabled={pendente}
          className="rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          Aprovar
        </button>
        <button
          name="decisao"
          value="recusar"
          disabled={pendente}
          className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
        >
          Recusar
        </button>
      </div>
      {estado.erro && <p className="text-sm text-red-600">{estado.erro}</p>}
    </form>
  );
}
