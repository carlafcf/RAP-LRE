"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { cidadeValida } from "@/lib/perfil";
import { caminhoInterno, usuarioAtual } from "@/lib/sessao";

export type EstadoPerfil = { erro?: string };

/** Salva estado, cidade, interesses e se o e-mail aparece no perfil (primeiro acesso ou edição do perfil). */
export async function salvarPerfil(_: EstadoPerfil, form: FormData): Promise<EstadoPerfil> {
  const u = await usuarioAtual();
  if (!u) redirect("/entrar");

  const estado = String(form.get("estado") ?? "");
  const cidade = String(form.get("cidade") ?? "").trim();
  if (!(await cidadeValida(estado, cidade))) return { erro: "Escolha o estado e uma cidade da lista." };

  const ids = form.getAll("interesses").map(String);
  const interesses = await db.disciplina.findMany({
    where: { id: { in: ids }, status: "APROVADA" },
    select: { id: true },
  });

  await db.user.update({
    where: { id: u.id },
    data: {
      estado,
      cidade,
      interesses: { set: interesses },
      mostrarEmail: form.get("mostrarEmail") === "1",
      perfilCompletoEm: u.perfilCompleto ? undefined : new Date(),
    },
  });

  revalidatePath("/", "layout");
  redirect(caminhoInterno(String(form.get("voltar") ?? "")));
}
