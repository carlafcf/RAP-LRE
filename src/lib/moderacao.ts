import { db } from "./db";
import { tempoRelativo } from "./tempo";
import type { Usuario } from "./sessao";
import { quemSalvou } from "./pastas";
import { encerrarDenuncias } from "./denuncias";

export const TAMANHO_MAXIMO_MENSAGEM = 2000;

/** Aula bloqueada só é vista pelo autor e pelos administradores. */
export function podeVerAula(aula: { bloqueada: boolean; autorId: string | null }, u: Usuario | null) {
  return !aula.bloqueada || (u !== null && (u.id === aula.autorId || u.papel === "ADMIN"));
}

const idsAdmins = async () =>
  (await db.user.findMany({ where: { papel: "ADMIN" }, select: { id: true } })).map((u) => u.id);

/** Bloqueia a aula, registra o motivo na conversa e avisa o autor e quem a salvou em pastas. */
export async function bloquearAula(aulaId: string, adminId: string, motivo: string) {
  const aula = await db.aula.findUniqueOrThrow({ where: { id: aulaId }, select: { autorId: true, bloqueada: true } });
  if (aula.bloqueada) return;
  const salvaram = await quemSalvou(aulaId, [aula.autorId, adminId]);
  await db.$transaction([
    db.notificacao.createMany({
      data: salvaram.map((usuarioId) => ({ tipo: "AULA_SALVA_BLOQUEADA" as const, usuarioId, autorId: adminId, aulaId })),
    }),
    db.aula.update({ where: { id: aulaId }, data: { bloqueada: true, bloqueadaEm: new Date(), motivoBloqueio: motivo } }),
    db.mensagemModeracao.create({ data: { aulaId, autorId: adminId, tipo: "BLOQUEIO", texto: motivo } }),
    ...(aula.autorId && aula.autorId !== adminId
      ? [db.notificacao.create({ data: { tipo: "AULA_BLOQUEADA", usuarioId: aula.autorId, autorId: adminId, aulaId } })]
      : []),
  ]);
  await encerrarDenuncias(aulaId, adminId, "PROCEDENTE");
}

/** Desbloqueia a aula, registra na conversa e avisa o autor e quem a salvou. Os avisos pendentes do bloqueio deixam de valer. */
export async function desbloquearAula(aulaId: string, adminId: string, mensagem?: string) {
  const aula = await db.aula.findUniqueOrThrow({ where: { id: aulaId }, select: { autorId: true, bloqueada: true } });
  if (!aula.bloqueada) return;
  const salvaram = await quemSalvou(aulaId, [aula.autorId, adminId]);
  await db.$transaction([
    db.notificacao.createMany({
      data: salvaram.map((usuarioId) => ({ tipo: "AULA_SALVA_DESBLOQUEADA" as const, usuarioId, autorId: adminId, aulaId })),
    }),
    db.aula.update({ where: { id: aulaId }, data: { bloqueada: false, bloqueadaEm: null, motivoBloqueio: null } }),
    db.mensagemModeracao.create({
      data: { aulaId, autorId: adminId, tipo: "DESBLOQUEIO", texto: mensagem?.trim() || "Aula desbloqueada." },
    }),
    db.notificacao.updateMany({
      where: { aulaId, lida: false, tipo: { in: ["AULA_BLOQUEADA", "MENSAGEM_MODERACAO", "AULA_SALVA_BLOQUEADA"] } },
      data: { lida: true },
    }),
    ...(aula.autorId && aula.autorId !== adminId
      ? [db.notificacao.create({ data: { tipo: "AULA_DESBLOQUEADA", usuarioId: aula.autorId, autorId: adminId, aulaId } })]
      : []),
  ]);
}

/**
 * Mensagem na conversa da aula bloqueada.
 * Do autor → avisa todos os administradores. De um administrador → avisa o autor.
 */
export async function enviarMensagem(aulaId: string, remetente: Usuario, texto: string) {
  const aula = await db.aula.findUniqueOrThrow({ where: { id: aulaId }, select: { autorId: true, bloqueada: true } });
  const ehAutor = remetente.id === aula.autorId;
  if (!aula.bloqueada || (!ehAutor && remetente.papel !== "ADMIN")) throw new Error("Sem permissão");

  const destinatarios = ehAutor ? (await idsAdmins()).filter((id) => id !== remetente.id) : aula.autorId ? [aula.autorId] : [];
  await db.$transaction([
    db.mensagemModeracao.create({ data: { aulaId, autorId: remetente.id, texto } }),
    db.notificacao.createMany({
      data: destinatarios.map((usuarioId) => ({ tipo: "MENSAGEM_MODERACAO" as const, usuarioId, autorId: remetente.id, aulaId })),
    }),
  ]);
}

export type MensagemVisivel = {
  id: string;
  tipo: "MENSAGEM" | "BLOQUEIO" | "DESBLOQUEIO";
  texto: string;
  quando: string;
  criadoEm: Date;
  autor: { id: string; nome: string; admin: boolean };
};

export async function conversaDaAula(aulaId: string): Promise<MensagemVisivel[]> {
  const lista = await db.mensagemModeracao.findMany({
    where: { aulaId },
    orderBy: { criadoEm: "asc" },
    select: { id: true, tipo: true, texto: true, criadoEm: true, autor: { select: { id: true, name: true, papel: true } } },
  });
  return lista.map((m) => ({
    id: m.id,
    tipo: m.tipo,
    texto: m.texto,
    criadoEm: m.criadoEm,
    quando: tempoRelativo(m.criadoEm),
    autor: { id: m.autor.id, nome: m.autor.name, admin: m.autor.papel === "ADMIN" },
  }));
}
