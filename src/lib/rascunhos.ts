import { db } from "./db";
import { normalizarRascunho } from "./formulario-aula";
import { tempoRelativo } from "./tempo";
import { midiaDaAula } from "./aulas";

/** Rascunhos do professor, o mais recente primeiro. */
export async function rascunhosDoUsuario(usuarioId: string) {
  const lista = await db.rascunho.findMany({
    where: { autorId: usuarioId },
    orderBy: { atualizadoEm: "desc" },
    select: { id: true, titulo: true, atualizadoEm: true, promptIa: true, adaptadaDeId: true },
  });
  return lista.map((r) => ({ ...r, quando: tempoRelativo(r.atualizadoEm) }));
}

/** Um rascunho do próprio professor (null se não existir ou for de outra pessoa). */
export async function rascunhoDoUsuario(id: string, usuarioId: string) {
  const r = await db.rascunho.findFirst({ where: { id, autorId: usuarioId } });
  if (!r) return null;
  const original = r.adaptadaDeId
    ? await db.aula.findFirst({
        where: { id: r.adaptadaDeId, bloqueada: false },
        select: { id: true, titulo: true, autor: { select: { name: true } } },
      })
    : null;
  const midiaHerdada = original ? await midiaDaAula(original.id) : [];
  return { id: r.id, dados: normalizarRascunho(r.dados), promptIa: r.promptIa, original, adaptadaDeId: r.adaptadaDeId, midiaHerdada };
}
