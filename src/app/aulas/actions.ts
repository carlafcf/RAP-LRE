"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { AulaSchema, NIVEIS, linhas } from "@/lib/aulas";
import { ErroGeracao, gerarAula } from "@/lib/ia";
import { z } from "zod";

export type EstadoForm = { erro?: string };

/** Cadastro manual de uma aula. */
export async function cadastrarAula(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const dados = AulaSchema.safeParse({
    titulo: form.get("titulo"),
    resumo: form.get("resumo"),
    nivel: form.get("nivel"),
    duracaoMinutos: Number(form.get("duracaoMinutos")),
    plataforma: String(form.get("plataforma") ?? ""),
    objetivos: linhas(form.get("objetivos")),
    materiais: linhas(form.get("materiais")),
    roteiro: form.get("roteiro"),
    avaliacao: String(form.get("avaliacao") ?? ""),
    palavrasChave: String(form.get("palavrasChave") ?? "")
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean),
  });
  if (!dados.success) {
    return { erro: "Verifique os campos: " + dados.error.issues.map((i) => i.path.join(".")).join(", ") };
  }

  const aula = await db.aula.create({ data: { ...dados.data, origem: "MANUAL" } });
  revalidatePath("/aulas");
  redirect(`/aulas/${aula.id}`);
}

const PedidoSchema = z.object({
  tema: z.string().min(3),
  nivel: z.enum(NIVEIS),
  duracaoMinutos: z.number().int().min(10).max(600),
  plataforma: z.string().optional(),
  observacoes: z.string().optional(),
});

/** Gera uma aula com a IA e a salva no repositório. */
export async function gerarAulaComIa(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const pedido = PedidoSchema.safeParse({
    tema: form.get("tema"),
    nivel: form.get("nivel"),
    duracaoMinutos: Number(form.get("duracaoMinutos")),
    plataforma: String(form.get("plataforma") ?? "") || undefined,
    observacoes: String(form.get("observacoes") ?? "") || undefined,
  });
  if (!pedido.success) return { erro: "Informe o tema, a etapa e a duração da aula." };

  let id: string;
  try {
    const dados = await gerarAula(pedido.data);
    const aula = await db.aula.create({
      data: { ...dados, origem: "IA", promptIa: JSON.stringify(pedido.data) },
    });
    id = aula.id;
  } catch (e) {
    if (e instanceof ErroGeracao) return { erro: e.message };
    console.error(e);
    return { erro: "Não foi possível gerar a aula agora. Tente novamente em instantes." };
  }

  revalidatePath("/aulas");
  redirect(`/aulas/${id}`);
}
