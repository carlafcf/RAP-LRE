import { createHmac } from "node:crypto";
import { db } from "@/lib/db";
import { ehAdmin, usuarioAtual } from "@/lib/sessao";

/** Código estável e não reversível para um id (o mesmo professor/aula tem sempre o mesmo código). */
const codigo = (prefixo: string, id: string | null) =>
  id
    ? `${prefixo}${createHmac("sha256", process.env.BETTER_AUTH_SECRET ?? "desenvolvimento").update(`export:${id}`).digest("hex").slice(0, 10)}`
    : "";

const mes = (d: Date | null) => (d ? d.toISOString().slice(0, 7) : "");

function csv(cabecalho: string[], linhas: (string | number | boolean | null)[][]) {
  const celula = (v: string | number | boolean | null) => {
    const t = v === null ? "" : typeof v === "boolean" ? (v ? "sim" : "não") : String(v);
    return /[";\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  // BOM para o Excel reconhecer UTF-8 (acentos).
  return "﻿" + [cabecalho, ...linhas].map((l) => l.map(celula).join(";")).join("\r\n");
}

async function aulas() {
  const lista = await db.aula.findMany({
    orderBy: { criadoEm: "asc" },
    select: {
      id: true,
      autorId: true,
      criadoEm: true,
      origem: true,
      bloqueada: true,
      adaptadaDeTitulo: true,
      anosEscolares: true,
      duracaoMinutos: true,
      alunosPorKit: true,
      kits: true,
      linguagem: true,
      competicoes: true,
      videos: true,
      autor: { select: { estado: true } },
      disciplinas: { select: { nome: true } },
      arquivos: { select: { tipo: true } },
      _count: { select: { execucoes: true, curtidas: true, comentarios: true } },
      execucoes: { where: { relatoEm: { not: null } }, select: { usuarioId: true } },
    },
  });
  return csv(
    ["aula", "professor", "estado_autor", "mes_publicacao", "origem", "adaptacao", "bloqueada", "disciplinas", "anos_escolares",
      "duracao_min", "alunos_por_kit", "kits", "linguagem", "competicoes", "fotos", "videos", "execucoes", "relatos", "curtidas", "comentarios"],
    lista.map((a) => [
      codigo("A", a.id), codigo("P", a.autorId), a.autor?.estado ?? "", mes(a.criadoEm), a.origem, Boolean(a.adaptadaDeTitulo), a.bloqueada,
      a.disciplinas.map((d) => d.nome).join(" | "), a.anosEscolares.join(" | "), a.duracaoMinutos, a.alunosPorKit,
      a.kits.join(" | "), a.linguagem, a.competicoes.join(" | "), a.arquivos.length, a.videos.length,
      a._count.execucoes, a.execucoes.length, a._count.curtidas, a._count.comentarios,
    ]),
  );
}

async function execucoes() {
  const lista = await db.execucao.findMany({
    orderBy: { criadoEm: "asc" },
    select: { aulaId: true, usuarioId: true, criadoEm: true, anoEscolar: true, duracaoReal: true, dificuldade: true, relatoEm: true, relato: true, usuario: { select: { estado: true } } },
  });
  return csv(
    ["aula", "professor", "estado", "mes_execucao", "ano_escolar", "duracao_real_min", "dificuldade", "tem_relato_escrito"],
    lista.map((e) => [
      codigo("A", e.aulaId), codigo("P", e.usuarioId), e.usuario.estado ?? "", mes(e.criadoEm), e.anoEscolar, e.duracaoReal, e.dificuldade, Boolean(e.relato),
    ]),
  );
}

async function professores() {
  const lista = await db.user.findMany({
    where: { perfilCompletoEm: { not: null } },
    orderBy: { perfilCompletoEm: "asc" },
    select: {
      id: true,
      estado: true,
      perfilCompletoEm: true,
      interesses: { select: { nome: true } },
      _count: { select: { aulas: true, execucoes: true, comentarios: true, seguidores: true } },
    },
  });
  return csv(
    ["professor", "estado", "mes_cadastro", "interesses", "aulas_publicadas", "execucoes", "comentarios", "seguidores"],
    lista.map((u) => [
      codigo("P", u.id), u.estado, mes(u.perfilCompletoEm), u.interesses.map((i) => i.nome).join(" | "),
      u._count.aulas, u._count.execucoes, u._count.comentarios, u._count.seguidores,
    ]),
  );
}

const GERADORES = { aulas, execucoes, professores } as const;

/** Exportação anônima para o painel de impacto (só administradores). */
export async function GET(_: Request, { params }: { params: Promise<{ tipo: string }> }) {
  if (!ehAdmin(await usuarioAtual())) return new Response("Sem permissão", { status: 403 });
  const { tipo } = await params;
  if (!(tipo in GERADORES)) return new Response("Não encontrado", { status: 404 });
  const conteudo = await GERADORES[tipo as keyof typeof GERADORES]();
  const data = new Date().toISOString().slice(0, 10);
  return new Response(conteudo, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="rap-lre-${tipo}-${data}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
