"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { usuarioAtual } from "@/lib/sessao";

/** Seguir ou deixar de seguir um professor. */
export async function alternarSeguir(seguidoId: string, seguir: boolean): Promise<{ ok: boolean }> {
  const u = await usuarioAtual();
  if (!u?.perfilCompleto || u.id === seguidoId) return { ok: false };
  if (!(await db.user.findUnique({ where: { id: seguidoId }, select: { id: true } }))) return { ok: false };

  const chave = { seguidorId_seguidoId: { seguidorId: u.id, seguidoId } };
  if (seguir) {
    const ja = await db.seguidor.findUnique({ where: chave });
    if (!ja) {
      await db.seguidor.create({ data: { seguidorId: u.id, seguidoId } });
      // Um aviso por pessoa: seguir/deixar de seguir várias vezes não gera vários avisos.
      const avisoPendente = await db.notificacao.findFirst({
        where: { usuarioId: seguidoId, autorId: u.id, tipo: "NOVO_SEGUIDOR", lida: false },
        select: { id: true },
      });
      if (!avisoPendente) await db.notificacao.create({ data: { tipo: "NOVO_SEGUIDOR", usuarioId: seguidoId, autorId: u.id } });
    }
  } else {
    await db.seguidor.deleteMany({ where: { seguidorId: u.id, seguidoId } });
  }
  revalidatePath(`/professores/${seguidoId}`);
  revalidatePath("/");
  revalidatePath("/seguindo");
  return { ok: true };
}
