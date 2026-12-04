"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { quemSalvou } from "@/lib/pastas";
import { usuarioAtual } from "@/lib/sessao";

/** Conta que fica no lugar do autor em comentários de quem excluiu a conta (para não apagar as respostas dos outros). */
const ID_USUARIO_REMOVIDO = "usuario-removido";

export type EstadoExclusao = { erro?: string };

/**
 * Exclui a conta do professor (direito de eliminação da LGPD).
 * - aulas: "manter" (continuam publicadas, sem autor) ou "excluir" (quem salvou é avisado);
 * - comentários viram "comentário removido", mantendo as respostas de outras pessoas;
 * - curtidas, execuções, pastas, propostas, denúncias, avisos e sessões são apagados.
 */
export async function excluirConta(_: EstadoExclusao, form: FormData): Promise<EstadoExclusao> {
  const u = await usuarioAtual();
  if (!u) redirect("/entrar");
  if (String(form.get("confirmacao") ?? "").trim().toUpperCase() !== "EXCLUIR") {
    return { erro: "Para confirmar, digite EXCLUIR no campo indicado." };
  }
  const aulasDecisao = form.get("aulas") === "excluir" ? "excluir" : "manter";

  if (u.papel === "ADMIN") {
    const outros = await db.user.count({ where: { papel: "ADMIN", id: { not: u.id } } });
    if (outros === 0) return { erro: "Você é o único administrador. Torne outra pessoa administradora antes de excluir sua conta." };
  }

  const minhasAulas = await db.aula.findMany({ where: { autorId: u.id }, select: { id: true, titulo: true } });

  if (aulasDecisao === "excluir") {
    for (const aula of minhasAulas) {
      const avisar = await quemSalvou(aula.id, [u.id]);
      await db.$transaction([
        db.notificacao.deleteMany({ where: { aulaId: aula.id } }),
        db.notificacao.createMany({
          data: avisar.map((usuarioId) => ({ tipo: "AULA_EXCLUIDA" as const, usuarioId, autorId: u.id, tituloAula: aula.titulo })),
        }),
        db.aula.delete({ where: { id: aula.id } }),
      ]);
    }
  } else {
    // Adaptações de aulas dele deixam de mostrar o nome guardado do autor original.
    await db.aula.updateMany({ where: { adaptadaDeId: { in: minhasAulas.map((a) => a.id) } }, data: { adaptadaDeAutor: null } });
  }
  // Adaptações que guardaram o nome dele como autor de uma aula original já excluída.
  await db.aula.updateMany({ where: { adaptadaDeId: null, adaptadaDeAutor: u.name }, data: { adaptadaDeAutor: null } });

  // Comentários: passam para a conta "Usuário removido", sem texto.
  await db.user.upsert({
    where: { id: ID_USUARIO_REMOVIDO },
    update: {},
    create: { id: ID_USUARIO_REMOVIDO, name: "Usuário removido", email: "usuario-removido@rap-lre.invalid", emailVerified: false },
  });
  await db.comentario.updateMany({ where: { autorId: u.id }, data: { autorId: ID_USUARIO_REMOVIDO, removido: true, texto: "" } });
  // Avisos que ele causou a outras pessoas também saem.
  await db.notificacao.deleteMany({ where: { autorId: u.id } });

  // O resto (sessões, curtidas, execuções, pastas, seguidores, denúncias, mensagens) sai junto com a conta.
  await db.user.delete({ where: { id: u.id } });
  redirect("/?conta=excluida");
}
