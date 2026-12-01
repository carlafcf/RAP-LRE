"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { AulaFormSchema, disciplinasAprovadas, linhas, type RascunhoAula } from "@/lib/aulas";
import { ErroGeracao, gerarRascunho } from "@/lib/ia";
import { usuarioAtual } from "@/lib/sessao";

export type EstadoForm = { erro?: string };

function json(valor: FormDataEntryValue | null) {
  try {
    return JSON.parse(String(valor ?? "[]"));
  } catch {
    return [];
  }
}

/** Lê e valida o formulário do assistente; devolve os dados prontos para o banco ou o erro. */
async function lerFormulario(form: FormData) {
  const dados = AulaFormSchema.safeParse({
    titulo: form.get("titulo") ?? "",
    objetivo: form.get("objetivo") ?? "",
    contextualizacao: form.get("contextualizacao") ?? "",
    descricaoAtividade: form.get("descricaoAtividade") ?? "",
    disciplinaIds: form.getAll("disciplinaIds").map(String),
    conteudoIds: form.getAll("conteudoIds").map(String),
    fotosRobo: json(form.get("fotosRobo")),
    manualUrl: form.get("manualUrl") ?? "",
    kits: linhas(form.get("kits")),
    linguagem: form.get("linguagem") ?? "",
    codigoUrl: form.get("codigoUrl") ?? "",
    fotosAtividade: json(form.get("fotosAtividade")),
    materiais: linhas(form.get("materiais")),
    videos: linhas(form.get("videos")),
  });
  if (!dados.success) return { erro: dados.error.issues.map((i) => i.message).join(". ") };

  const { disciplinaIds, conteudoIds, fotosRobo, fotosAtividade, ...campos } = dados.data;
  // Só liga disciplinas e conteúdos aprovados.
  const [disciplinas, conteudos] = await Promise.all([
    db.disciplina.findMany({ where: { id: { in: disciplinaIds }, status: "APROVADA" }, select: { id: true } }),
    db.conteudo.findMany({ where: { id: { in: conteudoIds }, status: "APROVADA" }, select: { id: true } }),
  ]);
  const arquivos = [
    ...fotosRobo.map((f) => ({ ...f, tipo: "FOTO_ROBO" as const })),
    ...fotosAtividade.map((f) => ({ ...f, tipo: "FOTO_ATIVIDADE" as const })),
  ];
  return { campos, disciplinas, conteudos, arquivos };
}

/** Salva um plano de aula (cadastro manual ou rascunho da IA revisado pelo professor). */
export async function salvarAula(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const usuario = await usuarioAtual();
  if (!usuario) return { erro: "Sua sessão expirou. Entre novamente para salvar." };

  const lido = await lerFormulario(form);
  if ("erro" in lido) return { erro: lido.erro };
  const promptIa = form.get("promptIa");

  const aula = await db.aula.create({
    data: {
      ...lido.campos,
      origem: promptIa ? "IA" : "MANUAL",
      promptIa: promptIa ? String(promptIa) : null,
      autorId: usuario.id,
      disciplinas: { connect: lido.disciplinas },
      conteudos: { connect: lido.conteudos },
      arquivos: { create: lido.arquivos },
    },
  });
  revalidatePath("/", "layout");
  redirect(`/aulas/${aula.id}`);
}

/** Salva as alterações de uma aula. Só o autor edita (mesmo com a aula bloqueada, para poder corrigi-la). */
export async function atualizarAula(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const usuario = await usuarioAtual();
  if (!usuario) return { erro: "Sua sessão expirou. Entre novamente para salvar." };
  const aulaId = String(form.get("aulaId") ?? "");
  const aula = await db.aula.findUnique({ where: { id: aulaId }, select: { autorId: true } });
  if (!aula || aula.autorId !== usuario.id) return { erro: "Só o autor pode editar esta aula." };

  const lido = await lerFormulario(form);
  if ("erro" in lido) return { erro: lido.erro };

  await db.$transaction([
    db.arquivo.deleteMany({ where: { aulaId } }),
    db.aula.update({
      where: { id: aulaId },
      data: {
        ...lido.campos,
        disciplinas: { set: lido.disciplinas },
        conteudos: { set: lido.conteudos },
        arquivos: { create: lido.arquivos },
      },
    }),
  ]);
  revalidatePath("/", "layout");
  redirect(`/aulas/${aulaId}?salva=1`);
}

const PedidoSchema = z.object({
  tema: z.string().trim().min(3),
  kits: z.string().trim().optional(),
  linguagem: z.string().trim().optional(),
  observacoes: z.string().trim().optional(),
});

export type EstadoGeracao = { erro?: string; rascunho?: RascunhoAula; pedido?: string };

/** Pede um rascunho à IA. Nada é salvo: o professor revisa, completa (fotos, código...) e salva. */
export async function gerarRascunhoIa(_: EstadoGeracao, form: FormData): Promise<EstadoGeracao> {
  if (!(await usuarioAtual())) return { erro: "Sua sessão expirou. Entre novamente." };

  const pedido = PedidoSchema.safeParse({
    tema: form.get("tema"),
    kits: String(form.get("kits") ?? "") || undefined,
    linguagem: String(form.get("linguagem") ?? "") || undefined,
    observacoes: String(form.get("observacoes") ?? "") || undefined,
  });
  if (!pedido.success) return { erro: "Descreva o tema da aula." };

  try {
    const rascunho = await gerarRascunho(pedido.data, await disciplinasAprovadas());
    return { rascunho, pedido: JSON.stringify(pedido.data) };
  } catch (e) {
    if (e instanceof ErroGeracao) return { erro: e.message };
    console.error(e);
    return { erro: "Não foi possível gerar a aula agora. Tente novamente em instantes." };
  }
}
