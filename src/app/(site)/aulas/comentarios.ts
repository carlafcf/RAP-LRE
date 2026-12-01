"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { TAMANHO_MAXIMO_COMENTARIO, criarComentario } from "@/lib/comentarios";
import { podeModerar, usuarioAtual } from "@/lib/sessao";

export type EstadoComentario = { erro?: string; ok?: number };

export async function comentar(_: EstadoComentario, form: FormData): Promise<EstadoComentario> {
  const u = await usuarioAtual();
  if (!u?.perfilCompleto) return { erro: "Entre para comentar." };

  const aulaId = String(form.get("aulaId") ?? "");
  const paiId = String(form.get("paiId") ?? "") || undefined;
  const texto = String(form.get("texto") ?? "").trim();
  if (!texto) return { erro: "Escreva algo antes de enviar." };
  if (texto.length > TAMANHO_MAXIMO_COMENTARIO) {
    return { erro: `O comentário pode ter até ${TAMANHO_MAXIMO_COMENTARIO} caracteres.` };
  }

  try {
    await criarComentario({ aulaId, autorId: u.id, texto, paiId });
  } catch {
    return { erro: "Não foi possível enviar o comentário. Recarregue a página e tente de novo." };
  }
  revalidatePath(`/aulas/${aulaId}`);
  return { ok: Date.now() }; // valor novo a cada envio, para o formulário se limpar
}

/** O autor do comentário ou um moderador pode removê-lo. */
export async function removerComentario(form: FormData) {
  const u = await usuarioAtual();
  if (!u) return;
  const c = await db.comentario.findUnique({
    where: { id: String(form.get("id")) },
    select: { id: true, autorId: true, aulaId: true },
  });
  if (!c || (c.autorId !== u.id && !podeModerar(u))) return;
  await db.$transaction([
    db.comentario.update({ where: { id: c.id }, data: { removido: true } }),
    db.notificacao.deleteMany({ where: { comentarioId: c.id } }),
  ]);
  revalidatePath(`/aulas/${c.aulaId}`);
}

/** Marca como lidos os avisos de uma aula (ou todos). */
export async function marcarAvisosLidos(aulaId?: string) {
  const u = await usuarioAtual();
  if (!u) return;
  await db.notificacao.updateMany({
    where: { usuarioId: u.id, lida: false, ...(aulaId && { aulaId }) },
    data: { lida: true },
  });
  revalidatePath("/", "layout");
}
