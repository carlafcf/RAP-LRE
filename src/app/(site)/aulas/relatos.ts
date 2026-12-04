"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { ehAno } from "@/lib/anos-escolares";
import { ehDificuldade } from "@/lib/relatos";
import { usuarioAtual } from "@/lib/sessao";

export type EstadoRelato = { erro?: string; ok?: number };

/** Salva (ou atualiza) o relato de execução do professor. Também marca a aula como executada. */
export async function salvarRelato(_: EstadoRelato, form: FormData): Promise<EstadoRelato> {
  const u = await usuarioAtual();
  if (!u?.perfilCompleto) return { erro: "Entre para contar como foi." };
  const aulaId = String(form.get("aulaId") ?? "");
  const aula = await db.aula.findUnique({ where: { id: aulaId }, select: { autorId: true, bloqueada: true, titulo: true } });
  if (!aula || aula.bloqueada) return { erro: "Esta aula não está disponível." };

  const relato = String(form.get("relato") ?? "").trim().slice(0, 3000) || null;
  const ano = String(form.get("anoEscolar") ?? "");
  const anoEscolar = ehAno(ano) ? ano : null;
  const dur = Number(form.get("duracaoReal"));
  const duracaoReal = Number.isInteger(dur) && dur >= 5 && dur <= 600 ? dur : null;
  const dif = String(form.get("dificuldade") ?? "");
  const dificuldade = ehDificuldade(dif) ? dif : null;
  if (!relato && !anoEscolar && !duracaoReal && !dificuldade) {
    return { erro: "Preencha ao menos um campo para registrar o relato." };
  }

  const chave = { usuarioId_aulaId: { usuarioId: u.id, aulaId } };
  const anterior = await db.execucao.findUnique({ where: chave, select: { relatoEm: true } });
  const dados = { relato, anoEscolar, duracaoReal, dificuldade, relatoEm: new Date() };
  await db.execucao.upsert({ where: chave, create: { usuarioId: u.id, aulaId, ...dados }, update: dados });

  // O autor é avisado no primeiro relato de cada professor (edições não geram novo aviso).
  if (!anterior?.relatoEm && aula.autorId && aula.autorId !== u.id) {
    await db.notificacao.create({ data: { tipo: "RELATO_EXECUCAO", usuarioId: aula.autorId, autorId: u.id, aulaId } });
  }
  revalidatePath(`/aulas/${aulaId}`);
  return { ok: Date.now() };
}

export async function apagarRelato(form: FormData) {
  const u = await usuarioAtual();
  if (!u) return;
  const aulaId = String(form.get("aulaId") ?? "");
  await db.execucao.updateMany({
    where: { usuarioId: u.id, aulaId },
    data: { relato: null, anoEscolar: null, duracaoReal: null, dificuldade: null, relatoEm: null },
  });
  revalidatePath(`/aulas/${aulaId}`);
}
