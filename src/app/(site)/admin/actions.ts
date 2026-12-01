"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { ErroCatalogo, criarConteudo, criarDisciplina } from "@/lib/catalogo";
import { ehAdmin, usuarioAtual, type Papel } from "@/lib/sessao";

type Estado = { erro?: string; ok?: string };

async function admin() {
  const u = await usuarioAtual();
  return ehAdmin(u) ? u! : null;
}

export async function adicionarDisciplina(_: Estado, form: FormData): Promise<Estado> {
  const u = await admin();
  if (!u) return { erro: "Sem permissão." };
  try {
    const d = await criarDisciplina(String(form.get("nome") ?? ""), { tipo: "admin", usuarioId: u.id });
    revalidatePath("/admin");
    return { ok: `Disciplina "${d.nome}" cadastrada.` };
  } catch (e) {
    if (e instanceof ErroCatalogo) return { erro: e.message };
    throw e;
  }
}

export async function adicionarConteudo(_: Estado, form: FormData): Promise<Estado> {
  const u = await admin();
  if (!u) return { erro: "Sem permissão." };
  try {
    const c = await criarConteudo(String(form.get("disciplinaId") ?? ""), String(form.get("nome") ?? ""), {
      tipo: "admin",
      usuarioId: u.id,
    });
    revalidatePath("/admin");
    return { ok: `Conteúdo "${c.nome}" cadastrado.` };
  } catch (e) {
    if (e instanceof ErroCatalogo) return { erro: e.message };
    throw e;
  }
}

export async function excluirDisciplina(form: FormData) {
  if (!(await admin())) return;
  await db.disciplina.delete({ where: { id: String(form.get("id")) } });
  revalidatePath("/admin");
}

export async function excluirConteudo(form: FormData) {
  if (!(await admin())) return;
  await db.conteudo.delete({ where: { id: String(form.get("id")) } });
  revalidatePath("/admin");
}

const PAPEIS: Papel[] = ["ADMIN", "MODERADOR", "PROFESSOR"];

export async function alterarPapel(form: FormData) {
  const u = await admin();
  if (!u) return;
  const id = String(form.get("id"));
  const papel = String(form.get("papel")) as Papel;
  // Impede que o admin tire o próprio acesso por engano.
  if (!PAPEIS.includes(papel) || id === u.id) return;
  await db.user.update({ where: { id }, data: { papel } });
  revalidatePath("/admin");
}

// ---------------------------------------------------------------------------
// Fotos da tela de entrada
// ---------------------------------------------------------------------------

const ImagensSchema = z.array(
  z.object({
    url: z.string().refine((u) => /^https:\/\//i.test(u) || u.startsWith("/api/arquivos/"), "URL inválida"),
    nome: z.string(),
  }),
);

export async function adicionarImagensEntrada(_: Estado, form: FormData): Promise<Estado> {
  if (!(await admin())) return { erro: "Sem permissão." };
  let imagens;
  try {
    imagens = ImagensSchema.parse(JSON.parse(String(form.get("fotos") ?? "[]")));
  } catch {
    return { erro: "Não foi possível ler as imagens enviadas." };
  }
  if (imagens.length === 0) return { erro: "Envie ao menos uma foto." };
  const ultima = await db.imagemEntrada.aggregate({ _max: { ordem: true } });
  let ordem = (ultima._max.ordem ?? 0) + 1;
  await db.imagemEntrada.createMany({ data: imagens.map((i) => ({ url: i.url, ordem: ordem++ })) });
  revalidatePath("/admin");
  revalidatePath("/entrar");
  return { ok: `${imagens.length} foto(s) adicionada(s) à tela de entrada.` };
}

export async function atualizarImagemEntrada(form: FormData) {
  if (!(await admin())) return;
  const legenda = String(form.get("legenda") ?? "").trim().slice(0, 140);
  const ordem = Number.parseInt(String(form.get("ordem") ?? "0"), 10);
  await db.imagemEntrada.update({
    where: { id: String(form.get("id")) },
    data: { legenda: legenda || null, ordem: Number.isFinite(ordem) ? ordem : 0 },
  });
  revalidatePath("/admin");
  revalidatePath("/entrar");
}

export async function excluirImagemEntrada(form: FormData) {
  if (!(await admin())) return;
  await db.imagemEntrada.delete({ where: { id: String(form.get("id")) } });
  revalidatePath("/admin");
  revalidatePath("/entrar");
}

/** Envia o resumo semanal agora, só para o próprio admin (para conferir como chega). */
export async function enviarResumoTeste() {
  const u = await admin();
  if (!u) return;
  const { enviarResumoSemanal } = await import("@/lib/resumo-semanal");
  await enviarResumoSemanal({ apenasUsuarioId: u.id, ignorarIntervalo: true });
}
