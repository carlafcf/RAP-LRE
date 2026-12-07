"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { normalizarNomePasta, pastasParaAula, type PastaParaAula } from "@/lib/pastas";
import { usuarioAtual } from "@/lib/sessao";

/** Próxima posição da pasta: aulas novas entram no fim. */
async function proximaOrdem(pastaId: string) {
  const r = await db.itemPasta.aggregate({ where: { pastaId }, _max: { ordem: true } });
  return (r._max.ordem ?? 0) + 1;
}

async function professor() {
  const u = await usuarioAtual();
  return u?.perfilCompleto ? u : null;
}

/** Pastas do professor para o menu "Salvar" de uma aula. */
export async function listarPastasDaAula(aulaId: string): Promise<PastaParaAula[] | null> {
  const u = await professor();
  if (!u) return null;
  return pastasParaAula(u.id, aulaId);
}

/** Coloca ou tira a aula de uma pasta do professor. */
export async function alternarAulaNaPasta(pastaId: string, aulaId: string, colocar: boolean) {
  const u = await professor();
  if (!u) return { ok: false };
  const pasta = await db.pasta.findFirst({ where: { id: pastaId, usuarioId: u.id }, select: { id: true } });
  if (!pasta) return { ok: false };
  if (colocar) {
    const aula = await db.aula.findUnique({ where: { id: aulaId }, select: { bloqueada: true } });
    if (!aula || aula.bloqueada) return { ok: false };
    await db.itemPasta.upsert({
      where: { pastaId_aulaId: { pastaId, aulaId } },
      create: { pastaId, aulaId, ordem: await proximaOrdem(pastaId) },
      update: {},
    });
  } else {
    await db.itemPasta.deleteMany({ where: { pastaId, aulaId } });
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Cria uma pasta (e, se pedido, já coloca a aula nela). */
export async function criarPasta(nomeBruto: string, aulaId?: string, publica = true): Promise<{ erro?: string; pasta?: PastaParaAula }> {
  const u = await professor();
  if (!u) return { erro: "Entre para criar pastas." };
  const nome = normalizarNomePasta(nomeBruto);
  if (!nome) return { erro: "Dê um nome à pasta." };
  const existente = await db.pasta.findFirst({
    where: { usuarioId: u.id, nome: { equals: nome, mode: "insensitive" } },
    select: { id: true },
  });
  if (existente) return { erro: "Você já tem uma pasta com esse nome." };
  const pasta = await db.pasta.create({
    data: { usuarioId: u.id, nome, publica, ...(aulaId && { itens: { create: { aulaId, ordem: 1 } } }) },
    select: { id: true, nome: true },
  });
  revalidatePath("/", "layout");
  return { pasta: { ...pasta, contem: Boolean(aulaId), total: aulaId ? 1 : 0 } };
}

export async function criarPastaFormulario(
  _: { erro?: string; ok?: number },
  form: FormData,
): Promise<{ erro?: string; ok?: number }> {
  const r = await criarPasta(String(form.get("nome") ?? ""), undefined, form.get("visibilidade") !== "privada");
  return r.erro ? { erro: r.erro } : { ok: Date.now() };
}

export async function renomearPasta(form: FormData) {
  const u = await professor();
  if (!u) return;
  const nome = normalizarNomePasta(String(form.get("nome") ?? ""));
  if (!nome) return;
  const id = String(form.get("pastaId"));
  const conflito = await db.pasta.findFirst({
    where: { usuarioId: u.id, nome: { equals: nome, mode: "insensitive" }, NOT: { id } },
    select: { id: true },
  });
  if (conflito) return;
  await db.pasta.updateMany({ where: { id, usuarioId: u.id }, data: { nome } });
  revalidatePath("/", "layout");
}

/** Torna a pasta pública (aparece no perfil e pode ser compartilhada) ou privada. */
export async function mudarVisibilidadePasta(form: FormData) {
  const u = await professor();
  if (!u) return;
  const id = String(form.get("pastaId"));
  await db.pasta.updateMany({ where: { id, usuarioId: u.id }, data: { publica: form.get("publica") === "1" } });
  revalidatePath("/", "layout");
}

/** Exclui a pasta (as aulas continuam existindo; só saem da pasta). */
export async function excluirPasta(form: FormData) {
  const u = await professor();
  if (!u) return;
  await db.pasta.deleteMany({ where: { id: String(form.get("pastaId")), usuarioId: u.id } });
  revalidatePath("/", "layout");
  redirect("/pastas");
}

export async function removerDaPasta(form: FormData) {
  const u = await professor();
  if (!u) return;
  const pastaId = String(form.get("pastaId"));
  const pasta = await db.pasta.findFirst({ where: { id: pastaId, usuarioId: u.id }, select: { id: true } });
  if (!pasta) return;
  await db.itemPasta.deleteMany({ where: { pastaId, aulaId: String(form.get("aulaId")) } });
  revalidatePath("/", "layout");
}

/** Salva a ordem das aulas da pasta, na sequência recebida (a primeira vira a aula 1). */
export async function reordenarPasta(pastaId: string, aulaIds: string[]): Promise<{ ok: boolean }> {
  const u = await professor();
  if (!u) return { ok: false };
  const pasta = await db.pasta.findFirst({
    where: { id: pastaId, usuarioId: u.id },
    select: { itens: { select: { aulaId: true } } },
  });
  if (!pasta) return { ok: false };
  // Só aceita exatamente as aulas que estão na pasta (sem repetir nem faltar).
  const atuais = new Set(pasta.itens.map((i) => i.aulaId));
  if (aulaIds.length !== atuais.size || new Set(aulaIds).size !== aulaIds.length || !aulaIds.every((id) => atuais.has(id))) {
    return { ok: false };
  }
  await db.$transaction(
    aulaIds.map((aulaId, i) =>
      db.itemPasta.update({ where: { pastaId_aulaId: { pastaId, aulaId } }, data: { ordem: i + 1 } }),
    ),
  );
  revalidatePath(`/pastas/${pastaId}`);
  return { ok: true };
}
