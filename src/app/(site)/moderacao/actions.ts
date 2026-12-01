"use server";

import { revalidatePath } from "next/cache";
import { ErroCatalogo, decidirProposta } from "@/lib/catalogo";
import { podeModerar, usuarioAtual } from "@/lib/sessao";

export type EstadoDecisao = { erro?: string };

export async function decidir(_: EstadoDecisao, form: FormData): Promise<EstadoDecisao> {
  const u = await usuarioAtual();
  if (!podeModerar(u)) return { erro: "Sem permissão para moderar." };

  const tipo = form.get("tipo") === "disciplina" ? "disciplina" : "conteudo";
  const id = String(form.get("id"));
  const aprovar = form.get("decisao") === "aprovar";
  const motivo = String(form.get("motivo") ?? "").trim();
  if (!aprovar && !motivo) return { erro: "Informe o motivo da recusa para o professor." };

  try {
    await decidirProposta(tipo, id, aprovar ? { aprovar } : { aprovar, motivo }, u!.id);
  } catch (e) {
    if (e instanceof ErroCatalogo) return { erro: e.message };
    throw e;
  }
  revalidatePath("/moderacao");
  return {};
}
