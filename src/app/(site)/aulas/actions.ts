"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { AulaFormSchema, disciplinasAprovadas, linhas, midiaDaAula, type RascunhoAula } from "@/lib/aulas";
import { ErroGeracao, gerarRascunho } from "@/lib/ia";
import { usuarioAtual } from "@/lib/sessao";
import { Prisma } from "@/generated/prisma/client";
import { logicaParaSalvar, normalizarLogica } from "@/lib/logica";
import { IA_ATIVA, MSG_IA_DESATIVADA } from "@/lib/recursos";

export type EstadoForm = { erro?: string };

function json(valor: FormDataEntryValue | null) {
  try {
    return JSON.parse(String(valor ?? "[]"));
  } catch {
    return [];
  }
}

/** Lê e valida o formulário do assistente; devolve os dados prontos para o banco ou o erro. */
async function lerFormulario(form: FormData, midiaHerdada: string[] = []) {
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
    codigoTexto: String(form.get("codigoTexto") ?? ""),
    codigoIa: form.get("codigoIa") === "1",
    fotosAtividade: json(form.get("fotosAtividade")),
    componentesRobo: linhas(form.get("componentesRobo")),
    materiais: linhas(form.get("materiais")),
    videos: linhas(form.get("videos")),
    anosEscolares: form.getAll("anosEscolares").map(String),
    duracaoMinutos: form.get("duracaoMinutos") ?? "",
    alunosPorKit: form.get("alunosPorKit") ?? "",
    competicoes: form.getAll("competicoes").map(String),
    dificuldadeMontagem: String(form.get("dificuldadeMontagem") ?? ""),
    dificuldadeProgramacao: String(form.get("dificuldadeProgramacao") ?? ""),
    baseadaEm: String(form.get("baseadaEm") ?? ""),
    baseadaEmUrl: String(form.get("baseadaEmUrl") ?? ""),
  });
  if (!dados.success) return { erro: dados.error.issues.map((i) => i.message).join(". ") };

  const { disciplinaIds, conteudoIds, fotosRobo, fotosAtividade, ...resto } = dados.data;

  // Fotos e vídeos só com a confirmação de autorização de uso de imagem (ECA/LGPD).
  // Os copiados da aula original (adaptação) já foram autorizados pelo autor dela.
  const temMidia = fotosRobo.length + fotosAtividade.length + resto.videos.length > 0;
  const herdada = new Set(midiaHerdada);
  const temMidiaNova = [...fotosRobo, ...fotosAtividade].some((f) => !herdada.has(f.url)) || resto.videos.some((v) => !herdada.has(v));
  if (temMidiaNova && form.get("autorizacaoImagem") !== "on") {
    return { erro: "Confirme que você tem autorização de uso de imagem para as fotos e vídeos." };
  }
  let logicaBruta: unknown = null;
  try {
    logicaBruta = JSON.parse(String(form.get("logica") ?? "null"));
  } catch {
    // formulário antigo, sem lógica
  }
  const logica = logicaParaSalvar(normalizarLogica(logicaBruta));
  const campos = {
    ...resto,
    codigoIa: resto.codigoIa && Boolean(resto.codigoTexto),
    logica: logica ?? Prisma.DbNull,
    autorizacaoImagemEm: temMidia ? new Date() : null,
  };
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

  // Adaptação: liga à aula original (que precisa estar disponível) e guarda título e autor dela.
  const adaptadaDeId = String(form.get("adaptadaDeId") ?? "") || null;
  const original = adaptadaDeId
    ? await db.aula.findFirst({
        where: { id: adaptadaDeId, bloqueada: false },
        select: { id: true, titulo: true, autorId: true, autor: { select: { name: true } } },
      })
    : null;
  if (adaptadaDeId && !original) return { erro: "A aula original não está mais disponível para adaptação." };

  const lido = await lerFormulario(form, original ? await midiaDaAula(original.id) : []);
  if ("erro" in lido) return { erro: lido.erro };
  const promptIa = form.get("promptIa");

  const aula = await db.aula.create({
    data: {
      ...lido.campos,
      ...(original && {
        adaptadaDeId: original.id,
        adaptadaDeTitulo: original.titulo,
        adaptadaDeAutor: original.autor?.name ?? null,
      }),
      origem: promptIa ? "IA" : "MANUAL",
      promptIa: promptIa ? String(promptIa) : null,
      autorId: usuario.id,
      disciplinas: { connect: lido.disciplinas },
      conteudos: { connect: lido.conteudos },
      arquivos: { create: lido.arquivos },
    },
  });
  // O rascunho que deu origem à aula não é mais necessário.
  const rascunhoId = String(form.get("rascunhoId") ?? "");
  if (rascunhoId) await db.rascunho.deleteMany({ where: { id: rascunhoId, autorId: usuario.id } });
  // Quem segue o professor fica sabendo da aula nova.
  const seguidores = await db.seguidor.findMany({ where: { seguidoId: usuario.id }, select: { seguidorId: true } });
  if (seguidores.length) {
    await db.notificacao.createMany({
      data: seguidores.map((s) => ({ tipo: "NOVA_AULA_SEGUIDO" as const, usuarioId: s.seguidorId, autorId: usuario.id, aulaId: aula.id })),
    });
  }
  if (original?.autorId && original.autorId !== usuario.id) {
    await db.notificacao.create({
      data: { tipo: "AULA_ADAPTADA", usuarioId: original.autorId, autorId: usuario.id, aulaId: aula.id, tituloAula: original.titulo },
    });
  }
  revalidatePath("/", "layout");
  redirect(`/aulas/${aula.id}`);
}

/** Salva as alterações de uma aula. Só o autor edita (mesmo com a aula bloqueada, para poder corrigi-la). */
export async function atualizarAula(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const usuario = await usuarioAtual();
  if (!usuario) return { erro: "Sua sessão expirou. Entre novamente para salvar." };
  const aulaId = String(form.get("aulaId") ?? "");
  const aula = await db.aula.findUnique({ where: { id: aulaId }, select: { autorId: true, adaptadaDeId: true } });
  if (!aula || aula.autorId !== usuario.id) return { erro: "Só o autor pode editar esta aula." };

  const lido = await lerFormulario(form, aula.adaptadaDeId ? await midiaDaAula(aula.adaptadaDeId) : []);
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
  if (!IA_ATIVA) return { erro: MSG_IA_DESATIVADA };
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
