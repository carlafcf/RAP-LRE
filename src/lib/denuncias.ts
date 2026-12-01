import { db } from "./db";

export { MOTIVOS_DENUNCIA, ehMotivo, type MotivoDenuncia } from "./motivos-denuncia";
import type { MotivoDenuncia } from "./motivos-denuncia";

export class ErroDenuncia extends Error {}

const idsAdmins = async () => (await db.user.findMany({ where: { papel: "ADMIN" }, select: { id: true } })).map((u) => u.id);

/** Registra a denúncia e avisa os administradores. */
export async function criarDenuncia(aulaId: string, autorId: string, motivo: MotivoDenuncia, descricao: string | null) {
  const aula = await db.aula.findUnique({ where: { id: aulaId }, select: { autorId: true, bloqueada: true } });
  if (!aula || aula.bloqueada) throw new ErroDenuncia("Esta aula não está disponível.");
  if (aula.autorId === autorId) throw new ErroDenuncia("Você não pode denunciar a própria aula.");
  const aberta = await db.denuncia.findFirst({ where: { aulaId, autorId, status: "ABERTA" }, select: { id: true } });
  if (aberta) throw new ErroDenuncia("Você já denunciou esta aula. A administração vai analisar.");

  const admins = (await idsAdmins()).filter((id) => id !== autorId);
  await db.$transaction([
    db.denuncia.create({ data: { aulaId, autorId, motivo, descricao } }),
    db.notificacao.createMany({
      data: admins.map((usuarioId) => ({ tipo: "DENUNCIA_RECEBIDA" as const, usuarioId, autorId, aulaId })),
    }),
  ]);
}

/** Fecha as denúncias abertas de uma aula e avisa quem denunciou. */
export async function encerrarDenuncias(aulaId: string, adminId: string, status: "PROCEDENTE" | "DESCARTADA") {
  const abertas = await db.denuncia.findMany({ where: { aulaId, status: "ABERTA" }, select: { autorId: true } });
  if (abertas.length === 0) return;
  const denunciantes = [...new Set(abertas.map((d) => d.autorId))].filter((id) => id !== adminId);
  await db.$transaction([
    db.denuncia.updateMany({
      where: { aulaId, status: "ABERTA" },
      data: { status, resolvidaPorId: adminId, resolvidaEm: new Date() },
    }),
    // Os avisos de "nova denúncia" desta aula deixam de ser novidade para os admins.
    db.notificacao.updateMany({ where: { aulaId, tipo: "DENUNCIA_RECEBIDA", lida: false }, data: { lida: true } }),
    db.notificacao.createMany({
      data: denunciantes.map((usuarioId) => ({ tipo: "DENUNCIA_ANALISADA" as const, usuarioId, autorId: adminId, aulaId })),
    }),
  ]);
}

export const contarDenunciasAbertas = () => db.denuncia.count({ where: { status: "ABERTA" } });
