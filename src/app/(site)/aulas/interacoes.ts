"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { usuarioAtual } from "@/lib/sessao";

export type Interacao = "curtida" | "execucao";

/** Marca ou desmarca "Gostei" / "Já executei" para o professor logado. Retorna o novo estado. */
export async function alternarInteracao(aulaId: string, tipo: Interacao, ligar: boolean) {
  const u = await usuarioAtual();
  if (!u?.perfilCompleto) return { ok: false as const };
  const aula = await db.aula.findUnique({ where: { id: aulaId }, select: { bloqueada: true } });
  if (!aula || aula.bloqueada) return { ok: false as const };

  const chave = { usuarioId_aulaId: { usuarioId: u.id, aulaId } };
  const dados = { usuarioId: u.id, aulaId };
  if (tipo === "curtida") {
    if (ligar) await db.curtida.upsert({ where: chave, create: dados, update: {} });
    else await db.curtida.deleteMany({ where: dados });
  } else {
    if (ligar) await db.execucao.upsert({ where: chave, create: dados, update: {} });
    else await db.execucao.deleteMany({ where: dados });
  }

  revalidatePath("/", "layout");
  return { ok: true as const };
}
