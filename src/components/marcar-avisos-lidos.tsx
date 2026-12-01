"use client";

import { useEffect } from "react";
import { marcarAvisosLidos } from "@/app/(site)/aulas/comentarios";

/** Ao abrir de fato a aula (não em prefetch), os avisos de comentários nela contam como lidos. */
export function MarcarAvisosLidos({ aulaId }: { aulaId: string }) {
  useEffect(() => {
    marcarAvisosLidos(aulaId);
  }, [aulaId]);
  return null;
}
