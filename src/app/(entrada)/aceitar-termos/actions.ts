"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { enviarConfirmacaoTermos } from "@/lib/email-termos";
import { caminhoInterno, usuarioAtual } from "@/lib/sessao";

export async function aceitarTermos(_: { erro?: string }, form: FormData): Promise<{ erro?: string }> {
  const u = await usuarioAtual();
  if (!u) redirect("/entrar");
  if (form.get("aceito") !== "on") return { erro: "Para continuar, marque que leu e aceita os termos." };
  const agora = new Date();
  await db.user.update({ where: { id: u.id }, data: { termosAceitosEm: agora } });
  // Registro do aceite no e-mail do professor.
  await enviarConfirmacaoTermos(u, agora);
  redirect(caminhoInterno(String(form.get("voltar") ?? "")));
}
