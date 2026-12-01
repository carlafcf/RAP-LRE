"use server";

import { revalidatePath } from "next/cache";
import { ErroDenuncia, criarDenuncia, ehMotivo, encerrarDenuncias } from "@/lib/denuncias";
import { ehAdmin, usuarioAtual } from "@/lib/sessao";

export type EstadoDenuncia = { erro?: string; ok?: boolean };

export async function denunciar(_: EstadoDenuncia, form: FormData): Promise<EstadoDenuncia> {
  const u = await usuarioAtual();
  if (!u?.perfilCompleto) return { erro: "Entre para denunciar." };
  const motivo = String(form.get("motivo") ?? "");
  if (!ehMotivo(motivo)) return { erro: "Escolha o motivo da denúncia." };
  const descricao = String(form.get("descricao") ?? "").trim().slice(0, 1000) || null;
  if (motivo === "OUTRO" && !descricao) return { erro: "Conte qual é o problema." };
  try {
    await criarDenuncia(String(form.get("aulaId")), u.id, motivo, descricao);
  } catch (e) {
    if (e instanceof ErroDenuncia) return { erro: e.message };
    throw e;
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function descartarDenuncias(form: FormData) {
  const u = await usuarioAtual();
  if (!ehAdmin(u)) return;
  await encerrarDenuncias(String(form.get("aulaId")), u!.id, "DESCARTADA");
  revalidatePath("/", "layout");
}
