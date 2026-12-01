"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { caminhoInterno, usuarioAtual } from "@/lib/sessao";

export async function aceitarTermos(_: { erro?: string }, form: FormData): Promise<{ erro?: string }> {
  const u = await usuarioAtual();
  if (!u) redirect("/entrar");
  if (form.get("aceito") !== "on") return { erro: "Para continuar, marque que leu e aceita os termos." };
  await db.user.update({ where: { id: u.id }, data: { termosAceitosEm: new Date() } });
  redirect(caminhoInterno(String(form.get("voltar") ?? "")));
}
