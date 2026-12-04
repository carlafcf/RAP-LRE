"use client";

import { useState } from "react";

export function CopiarCodigo({ codigo }: { codigo: string }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(codigo);
          setCopiado(true);
          setTimeout(() => setCopiado(false), 2000);
        } catch {
          // sem permissão de área de transferência: o professor pode selecionar o texto
        }
      }}
      className="rounded-lg border border-zinc-300 px-3 py-1 text-xs font-semibold hover:border-indigo-400 dark:border-zinc-700"
    >
      {copiado ? "✓ Copiado" : "Copiar código"}
    </button>
  );
}
