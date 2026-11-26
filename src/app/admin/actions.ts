"use server";

import { revalidatePath } from "next/cache";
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
