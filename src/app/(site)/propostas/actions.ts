"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { ErroCatalogo, criarConteudo, criarDisciplina } from "@/lib/catalogo";
import { usuarioAtual } from "@/lib/sessao";

export type EstadoProposta = { erro?: string; ok?: string };

export async function proporDisciplina(_: EstadoProposta, form: FormData): Promise<EstadoProposta> {
  const u = await usuarioAtual();
  if (!u) return { erro: "Entre novamente para enviar a proposta." };
  try {
    const d = await criarDisciplina(String(form.get("nome") ?? ""), { tipo: "proposta", usuarioId: u.id });
    revalidatePath("/propostas");
    return { ok: `Proposta da disciplina "${d.nome}" enviada para validação.` };
  } catch (e) {
    if (e instanceof ErroCatalogo) return { erro: e.message };
    throw e;
  }
}

export async function proporConteudo(_: EstadoProposta, form: FormData): Promise<EstadoProposta> {
  const u = await usuarioAtual();
  if (!u) return { erro: "Entre novamente para enviar a proposta." };
  try {
    const c = await criarConteudo(String(form.get("disciplinaId") ?? ""), String(form.get("nome") ?? ""), {
      tipo: "proposta",
      usuarioId: u.id,
    });
    revalidatePath("/propostas");
    return { ok: `Proposta do conteúdo "${c.nome}" enviada para validação.` };
  } catch (e) {
    if (e instanceof ErroCatalogo) return { erro: e.message };
    throw e;
  }
}

/** Chamado quando o professor abre a página de propostas: some o aviso de decisões novas. */
export async function marcarDecisoesVistas() {
  const u = await usuarioAtual();
  if (!u) return;
  const naoVistas = { propostoPorId: u.id, decisaoVista: false };
  await Promise.all([
    db.disciplina.updateMany({ where: naoVistas, data: { decisaoVista: true } }),
    db.conteudo.updateMany({ where: naoVistas, data: { decisaoVista: true } }),
  ]);
}
