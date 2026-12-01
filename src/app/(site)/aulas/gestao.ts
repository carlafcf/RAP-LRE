"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { TAMANHO_MAXIMO_MENSAGEM, bloquearAula, desbloquearAula, enviarMensagem } from "@/lib/moderacao";
import { ehAdmin, usuarioAtual } from "@/lib/sessao";
import { quemSalvou } from "@/lib/pastas";

export type EstadoGestao = { erro?: string; ok?: number };

/** O autor ou um administrador pode excluir a aula (com tudo que é dela: fotos, comentários, curtidas). */
export async function excluirAula(form: FormData) {
  const u = await usuarioAtual();
  const aula = await db.aula.findUnique({
    where: { id: String(form.get("aulaId")) },
    select: { id: true, autorId: true, titulo: true },
  });
  if (!u || !aula || (aula.autorId !== u.id && !ehAdmin(u))) return;

  // Avisa quem tinha a aula em pastas (e o autor, se quem excluiu foi a administração).
  // O aviso guarda o título, porque a aula deixa de existir.
  const avisar = await quemSalvou(aula.id, [u.id]);
  if (aula.autorId && aula.autorId !== u.id && !avisar.includes(aula.autorId)) avisar.push(aula.autorId);
  await db.$transaction([
    // Avisos antigos da aula (comentários, bloqueio...) perdem o sentido sem ela.
    db.notificacao.deleteMany({ where: { aulaId: aula.id } }),
    db.notificacao.createMany({
      data: avisar.map((usuarioId) => ({ tipo: "AULA_EXCLUIDA" as const, usuarioId, autorId: u.id, tituloAula: aula.titulo })),
    }),
    db.aula.delete({ where: { id: aula.id } }),
  ]);
  revalidatePath("/", "layout");
  redirect(aula.autorId === u.id ? `/professores/${u.id}?excluida=1` : "/aulas");
}

export async function bloquear(_: EstadoGestao, form: FormData): Promise<EstadoGestao> {
  const u = await usuarioAtual();
  if (!ehAdmin(u)) return { erro: "Só administradores podem bloquear aulas." };
  const motivo = String(form.get("motivo") ?? "").trim();
  if (motivo.length < 5) return { erro: "Explique ao professor o motivo do bloqueio." };
  await bloquearAula(String(form.get("aulaId")), u!.id, motivo.slice(0, TAMANHO_MAXIMO_MENSAGEM));
  revalidatePath("/", "layout");
  return { ok: Date.now() };
}

export async function desbloquear(form: FormData) {
  const u = await usuarioAtual();
  if (!ehAdmin(u)) return;
  await desbloquearAula(String(form.get("aulaId")), u!.id, String(form.get("mensagem") ?? "").slice(0, TAMANHO_MAXIMO_MENSAGEM));
  revalidatePath("/", "layout");
}

export async function enviarMensagemModeracao(_: EstadoGestao, form: FormData): Promise<EstadoGestao> {
  const u = await usuarioAtual();
  if (!u) return { erro: "Entre novamente para enviar." };
  const texto = String(form.get("texto") ?? "").trim();
  if (!texto) return { erro: "Escreva a mensagem." };
  if (texto.length > TAMANHO_MAXIMO_MENSAGEM) return { erro: `A mensagem pode ter até ${TAMANHO_MAXIMO_MENSAGEM} caracteres.` };
  const aulaId = String(form.get("aulaId"));
  try {
    await enviarMensagem(aulaId, u, texto);
  } catch {
    return { erro: "Não foi possível enviar. A aula pode ter sido desbloqueada; recarregue a página." };
  }
  revalidatePath(`/aulas/${aulaId}`);
  return { ok: Date.now() };
}
