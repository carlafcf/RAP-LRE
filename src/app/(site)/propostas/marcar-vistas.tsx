"use client";

import { useEffect } from "react";
import { marcarDecisoesVistas } from "./actions";

/**
 * Marca as decisões como vistas só quando a página é aberta de fato (não em prefetch).
 * O selo "Novo" continua visível nesta visita; o aviso do menu some na próxima navegação.
 */
export function MarcarVistas({ haNovas }: { haNovas: boolean }) {
  useEffect(() => {
    if (haNovas) marcarDecisoesVistas();
  }, [haNovas]);
  return null;
}
