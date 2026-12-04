import { db } from "./db";
import { Prisma } from "@/generated/prisma/client";
import { ehAno } from "./anos-escolares";
import { ehCompeticao } from "./competicoes";

/**
 * Priorização dos planos de aula.
 *
 * pontuação = (engajamento + completude + novidade) × bônus de interesse
 *
 * - engajamento: cada execução vale 3 e cada curtida vale 1. Execuções pesam mais porque mostram
 *   que a aula funcionou de verdade em sala. O peso cai pela metade a cada 45 dias, para a vitrine
 *   não ficar presa às mesmas aulas antigas. Execuções de professores do mesmo estado de quem está
 *   vendo valem o dobro (realidade e materiais parecidos).
 * - completude: +0,5 por item que ajuda a reproduzir a aula (foto do robô, manual, código, foto da
 *   atividade, vídeo), até +2,5.
 * - novidade: aulas novas ganham até +4, que some em 21 dias, para terem chance de receber as
 *   primeiras curtidas.
 * - interesse: ×1,5 se a aula é de uma disciplina de interesse de quem está vendo.
 */
export const PESOS = {
  execucao: 3,
  curtida: 1,
  meiaVidaDias: 45,
  mesmaRegiao: 2,
  itemCompletude: 0.5,
  novidadeMaxima: 4,
  novidadeDias: 21,
  interesse: 1.5,
  /** Execução com relato (conta como foi na turma) vale um pouco mais. */
  relato: 1,
  /** Na busca por texto, aulas com as palavras no título sobem. */
  buscaNoTitulo: 6,
};

const DIA = 24 * 60 * 60 * 1000;
const decaimento = (data: Date, agora: number) => Math.pow(0.5, (agora - data.getTime()) / DIA / PESOS.meiaVidaDias);

export type Filtros = {
  /** Texto livre: procura em título, objetivo, contexto, descrição, kits, componentes, materiais e linguagem, sem ligar para acentos. */
  nome?: string;
  disciplina?: string;
  autor?: string;
  /** Parte do nome do kit/controlador. */
  equipamento?: string;
  linguagem?: string;
  /** Código do ano escolar (ex.: "EF6"). */
  ano?: string;
  /** Duração máxima em minutos. */
  duracaoMax?: number;
  /** Código da competição (ex.: "OBR"). */
  competicao?: string;
};

export const OPCOES_DURACAO = [50, 100, 150, 200];

/** Palavras da busca (até 8), sem as muito curtas. */
const palavrasDaBusca = (texto: string) =>
  texto
    .split(/\s+/)
    .map((p) => p.trim())
    .filter((p) => p.length >= 2)
    .slice(0, 8);

const semAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export type Ordem = "relevancia" | "executadas" | "curtidas" | "recentes";

export const ROTULO_ORDEM: Record<Ordem, string> = {
  relevancia: "Mais relevantes",
  executadas: "Mais executadas",
  curtidas: "Mais curtidas",
  recentes: "Mais recentes",
};

export type Leitor = { id: string; estado: string | null; interesses: string[] } | null;

export type AulaCartao = {
  id: string;
  titulo: string;
  objetivo: string | null;
  kits: string[];
  anosEscolares: string[];
  duracaoMinutos: number | null;
  competicoes: string[];
  linguagem: string | null;
  autor: { id: string; nome: string } | null;
  disciplinas: { id: string; nome: string }[];
  foto: string | null;
  criadoEm: Date;
  /** Cadastrada nos últimos 14 dias. */
  nova: boolean;
  bloqueada: boolean;
  /** Está em alguma pasta de quem está vendo. */
  salva: boolean;
  /** É adaptação de outra aula. */
  adaptacao: boolean;
  curtidas: number;
  execucoes: number;
  curti: boolean;
  executei: boolean;
  pontuacao: number;
};

/** Dados do professor logado usados para personalizar a vitrine. */
export async function dadosLeitor(usuarioId: string | undefined): Promise<Leitor> {
  if (!usuarioId) return null;
  const u = await db.user.findUnique({
    where: { id: usuarioId },
    select: { id: true, estado: true, interesses: { select: { id: true } } },
  });
  return u ? { id: u.id, estado: u.estado, interesses: u.interesses.map((i) => i.id) } : null;
}

const escaparLike = (t: string) => t.replace(/[\\%_]/g, (c) => `\\${c}`);

async function whereDosFiltros(f: Filtros): Promise<Prisma.AulaWhereInput> {
  const e: Prisma.AulaWhereInput[] = [];
  if (f.nome) {
    // Cada palavra precisa aparecer em algum lugar do texto da aula; acentos e maiúsculas não importam.
    const palavras = palavrasDaBusca(f.nome);
    if (palavras.length) {
      const texto = Prisma.sql`unaccent(lower(
        coalesce(titulo, '') || ' ' || coalesce(objetivo, '') || ' ' || coalesce(contextualizacao, '') || ' ' ||
        coalesce("descricaoAtividade", '') || ' ' || array_to_string(kits, ' ') || ' ' ||
        array_to_string("componentesRobo", ' ') || ' ' || array_to_string(materiais, ' ') || ' ' || coalesce(linguagem, '')))`;
      const condicoes = palavras.map((p) => Prisma.sql`${texto} LIKE unaccent(lower(${`%${escaparLike(p)}%`}))`);
      const ids = await db.$queryRaw<{ id: string }[]>`SELECT id FROM "Aula" WHERE ${Prisma.join(condicoes, " AND ")}`;
      e.push({ id: { in: ids.map((i) => i.id) } });
    }
  }
  if (f.disciplina) {
    e.push({
      OR: [{ disciplinas: { some: { id: f.disciplina } } }, { conteudos: { some: { disciplinaId: f.disciplina } } }],
    });
  }
  if (f.autor) e.push({ autorId: f.autor });
  if (f.linguagem) e.push({ linguagem: { equals: f.linguagem, mode: "insensitive" } });
  if (f.equipamento) {
    // Busca parcial dentro da lista de kits (o Prisma só compara itens inteiros).
    const termo = `%${escaparLike(f.equipamento)}%`;
    const ids = await db.$queryRaw<{ id: string }[]>`
      SELECT id FROM "Aula" WHERE unaccent(lower(array_to_string(kits, ' '))) LIKE unaccent(lower(${termo}))`;
    e.push({ id: { in: ids.map((i) => i.id) } });
  }
  if (f.ano && ehAno(f.ano)) e.push({ anosEscolares: { has: f.ano } });
  if (f.duracaoMax) e.push({ duracaoMinutos: { lte: f.duracaoMax } });
  if (f.competicao && ehCompeticao(f.competicao)) e.push({ competicoes: { has: f.competicao } });
  return e.length ? { AND: e } : {};
}

/**
 * Busca planos de aula para a vitrine ou o catálogo, já ordenados.
 * A pontuação é calculada aqui, sobre os candidatos mais recentes (suficiente para o volume atual;
 * com milhares de aulas, vale mover o cálculo para o banco).
 */
export async function buscarAulas({
  filtros = {},
  leitor = null,
  ordem = "relevancia",
  limite = 24,
  onde = {},
  bloqueadasDe,
}: {
  filtros?: Filtros;
  leitor?: Leitor;
  ordem?: Ordem;
  limite?: number;
  /** Condição extra (ex.: excluir aulas já mostradas). */
  onde?: Prisma.AulaWhereInput;
  /** Mostra também as aulas bloqueadas deste autor (na página "Minhas aulas"). */
  bloqueadasDe?: string;
}): Promise<AulaCartao[]> {
  // Aulas bloqueadas pela administração não aparecem para ninguém, exceto o próprio autor.
  const visiveis: Prisma.AulaWhereInput = bloqueadasDe
    ? { OR: [{ bloqueada: false }, { autorId: bloqueadasDe }] }
    : { bloqueada: false };
  const where: Prisma.AulaWhereInput = { AND: [await whereDosFiltros(filtros), onde, visiveis] };
  const aulas = await db.aula.findMany({
    where,
    orderBy: { criadoEm: "desc" },
    take: 400,
    select: {
      id: true,
      titulo: true,
      objetivo: true,
      kits: true,
      anosEscolares: true,
      duracaoMinutos: true,
      competicoes: true,
      linguagem: true,
      manualUrl: true,
      codigoUrl: true,
      codigoTexto: true,
      videos: true,
      bloqueada: true,
      adaptadaDeTitulo: true,
      criadoEm: true,
      autor: { select: { id: true, name: true } },
      disciplinas: { select: { id: true, nome: true }, orderBy: { nome: "asc" } },
      conteudos: { select: { disciplinaId: true } },
      arquivos: { select: { tipo: true, url: true }, orderBy: { criadoEm: "asc" } },
      curtidas: { select: { usuarioId: true, criadoEm: true } },
      execucoes: { select: { usuarioId: true, criadoEm: true, relatoEm: true, usuario: { select: { estado: true } } } },
      itensPasta: { where: { pasta: { usuarioId: leitor?.id ?? "" } }, select: { pastaId: true }, take: 1 },
    },
  });

  const agora = Date.now();
  const palavras = filtros.nome ? palavrasDaBusca(filtros.nome).map(semAcento) : [];
  const tituloCombina = (titulo: string) => palavras.length > 0 && palavras.every((p) => semAcento(titulo).includes(p));
  const interesses = new Set(leitor?.interesses ?? []);

  const cartoes = aulas.map((a): AulaCartao => {
    const fotoRobo = a.arquivos.find((x) => x.tipo === "FOTO_ROBO");
    const fotoAtividade = a.arquivos.find((x) => x.tipo === "FOTO_ATIVIDADE");

    let engajamento = 0;
    for (const c of a.curtidas) engajamento += PESOS.curtida * decaimento(c.criadoEm, agora);
    for (const x of a.execucoes) {
      const regiao = leitor?.estado && x.usuario.estado === leitor.estado ? PESOS.mesmaRegiao : 1;
      engajamento += PESOS.execucao * regiao * decaimento(x.criadoEm, agora);
      if (x.relatoEm) engajamento += PESOS.relato * decaimento(x.relatoEm, agora);
    }
    const completude =
      PESOS.itemCompletude * [fotoRobo, a.manualUrl, a.codigoUrl || a.codigoTexto, fotoAtividade, a.videos.length > 0].filter(Boolean).length;
    const idadeDias = (agora - a.criadoEm.getTime()) / DIA;
    const novidade = PESOS.novidadeMaxima * Math.max(0, 1 - idadeDias / PESOS.novidadeDias);
    const deInteresse =
      a.disciplinas.some((d) => interesses.has(d.id)) || a.conteudos.some((c) => interesses.has(c.disciplinaId));

    return {
      id: a.id,
      titulo: a.titulo,
      objetivo: a.objetivo,
      kits: a.kits,
      anosEscolares: a.anosEscolares,
      duracaoMinutos: a.duracaoMinutos,
      competicoes: a.competicoes,
      linguagem: a.linguagem,
      autor: a.autor ? { id: a.autor.id, nome: a.autor.name } : null,
      disciplinas: a.disciplinas,
      foto: (fotoRobo ?? fotoAtividade)?.url ?? null,
      criadoEm: a.criadoEm,
      nova: idadeDias < 14,
      bloqueada: a.bloqueada,
      salva: a.itensPasta.length > 0,
      adaptacao: Boolean(a.adaptadaDeTitulo),
      curtidas: a.curtidas.length,
      execucoes: a.execucoes.length,
      curti: Boolean(leitor && a.curtidas.some((c) => c.usuarioId === leitor.id)),
      executei: Boolean(leitor && a.execucoes.some((x) => x.usuarioId === leitor.id)),
      pontuacao:
        (engajamento + completude + novidade + (tituloCombina(a.titulo) ? PESOS.buscaNoTitulo : 0)) *
        (deInteresse ? PESOS.interesse : 1),
    };
  });

  const comparar: Record<Ordem, (a: AulaCartao, b: AulaCartao) => number> = {
    relevancia: (a, b) => b.pontuacao - a.pontuacao,
    executadas: (a, b) => b.execucoes - a.execucoes || b.pontuacao - a.pontuacao,
    curtidas: (a, b) => b.curtidas - a.curtidas || b.pontuacao - a.pontuacao,
    recentes: (a, b) => b.criadoEm.getTime() - a.criadoEm.getTime(),
  };
  return cartoes.sort(comparar[ordem]).slice(0, limite);
}

/** Opções dos filtros de busca (só valores que existem em alguma aula; com `autorId`, só nas aulas dele). */
export async function opcoesDeBusca(autorId?: string) {
  const doAutor = autorId ? { autorId } : {};
  const [disciplinas, autores, linguagens, kits] = await Promise.all([
    db.disciplina.findMany({
      where: {
        status: "APROVADA",
        ...(autorId && {
          OR: [{ aulas: { some: doAutor } }, { conteudos: { some: { aulas: { some: doAutor } } } }],
        }),
      },
      orderBy: { nome: "asc" },
      select: { id: true, nome: true },
    }),
    db.user.findMany({
      where: { aulas: { some: {} } },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    db.aula.findMany({ where: { ...doAutor, linguagem: { not: null } }, distinct: ["linguagem"], select: { linguagem: true } }),
    autorId
      ? db.$queryRaw<{ kit: string }[]>`SELECT DISTINCT unnest(kits) AS kit FROM "Aula" WHERE "autorId" = ${autorId} ORDER BY 1`
      : db.$queryRaw<{ kit: string }[]>`SELECT DISTINCT unnest(kits) AS kit FROM "Aula" ORDER BY 1`,
  ]);
  const unicos = (l: string[]) =>
    [...new Map(l.map((v) => [v.trim().toLowerCase(), v.trim()])).values()].sort((a, b) => a.localeCompare(b, "pt-BR"));
  return {
    disciplinas,
    autores,
    linguagens: unicos(linguagens.map((l) => l.linguagem!).filter(Boolean)),
    equipamentos: unicos(kits.map((k) => k.kit).filter(Boolean)),
  };
}

export type OpcoesBusca = Awaited<ReturnType<typeof opcoesDeBusca>>;

/** Lê os filtros da URL (/aulas?nome=...&disciplina=...). */
export function filtrosDaUrl(p: Record<string, string | undefined>): Filtros {
  const limpo = (v?: string) => v?.trim().slice(0, 100) || undefined;
  const duracao = Number(p.duracao);
  return {
    nome: limpo(p.nome),
    disciplina: limpo(p.disciplina),
    autor: limpo(p.autor),
    equipamento: limpo(p.equipamento),
    linguagem: limpo(p.linguagem),
    ano: limpo(p.ano),
    duracaoMax: OPCOES_DURACAO.includes(duracao) ? duracao : undefined,
    competicao: limpo(p.competicao),
  };
}
