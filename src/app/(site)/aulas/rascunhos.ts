"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { usuarioAtual } from "@/lib/sessao";
import { normalizarRascunho } from "@/lib/formulario-aula";

const MAXIMO_RASCUNHOS = 50;

export type ResultadoRascunho = { id: string; erro?: undefined } | { erro: string; id?: undefined };

/** Cria ou atualiza um rascunho de aula do professor logado. */
export async function salvarRascunho(entrada: {
  id?: string;
  dados: unknown;
  promptIa?: string;
  adaptadaDeId?: string;
}): Promise<ResultadoRascunho> {
  const usuario = await usuarioAtual();
  if (!usuario) return { erro: "Sua sessão expirou. Entre novamente para salvar o rascunho." };

  const dados = normalizarRascunho(entrada.dados);
  const titulo = dados.titulo.trim() || "Aula sem título";
  if (JSON.stringify(dados).length > 300_000) return { erro: "O rascunho ficou grande demais para salvar." };

  if (entrada.id) {
    const { count } = await db.rascunho.updateMany({
      where: { id: entrada.id, autorId: usuario.id },
      data: { titulo, dados },
    });
    if (count) {
      revalidatePath("/aulas/nova");
      return { id: entrada.id };
    }
    // O rascunho foi apagado (ou publicado em outra aba): cria um novo.
  }

  const total = await db.rascunho.count({ where: { autorId: usuario.id } });
  if (total >= MAXIMO_RASCUNHOS) return { erro: `Você já tem ${MAXIMO_RASCUNHOS} rascunhos. Publique ou apague alguns antes.` };

  const novo = await db.rascunho.create({
    data: {
      autorId: usuario.id,
      titulo,
      dados,
      promptIa: entrada.promptIa?.slice(0, 5000) || null,
      adaptadaDeId: entrada.adaptadaDeId || null,
    },
  });
  revalidatePath("/aulas/nova");
  return { id: novo.id };
}

export async function excluirRascunho(form: FormData) {
  const usuario = await usuarioAtual();
  if (!usuario) return;
  await db.rascunho.deleteMany({ where: { id: String(form.get("id") ?? ""), autorId: usuario.id } });
  revalidatePath("/", "layout");
}
