import { db } from "./db";
import { tempoRelativo } from "./tempo";

export const TAMANHO_MAXIMO_COMENTARIO = 2000;

export type ComentarioVisivel = {
  id: string;
  texto: string;
  removido: boolean;
  criadoEm: Date;
  /** Ex.: "há 2 horas". */
  quando: string;
  autor: { id: string; nome: string; cidade: string | null; estado: string | null };
  respostas: Omit<ComentarioVisivel, "respostas">[];
};

/** Conversas de uma aula: comentários principais (mais novos primeiro) com respostas (mais antigas primeiro). */
export async function comentariosDaAula(aulaId: string): Promise<{ total: number; conversas: ComentarioVisivel[] }> {
  const todos = await db.comentario.findMany({
    where: { aulaId },
    orderBy: { criadoEm: "asc" },
    select: {
      id: true,
      texto: true,
      removido: true,
      criadoEm: true,
      paiId: true,
      autor: { select: { id: true, name: true, cidade: true, estado: true } },
    },
  });

  const formatar = (c: (typeof todos)[number]) => ({
    id: c.id,
    texto: c.removido ? "" : c.texto,
    removido: c.removido,
    criadoEm: c.criadoEm,
    quando: tempoRelativo(c.criadoEm),
    autor: { id: c.autor.id, nome: c.autor.name, cidade: c.autor.cidade, estado: c.autor.estado },
  });

  const conversas = todos
    .filter((c) => !c.paiId)
    .map((c) => ({ ...formatar(c), respostas: todos.filter((r) => r.paiId === c.id && !r.removido).map(formatar) }))
    // Comentário removido sem respostas some de vez.
    .filter((c) => !c.removido || c.respostas.length > 0)
    .reverse();

  return { total: todos.filter((c) => !c.removido).length, conversas };
}

/**
 * Cria um comentário (ou resposta) e avisa quem precisa saber:
 * - o autor da aula, quando alguém comenta na aula dele;
 * - o autor do comentário respondido, quando alguém responde a ele.
 * Ninguém é avisado sobre o próprio comentário, e cada pessoa recebe no máximo um aviso por comentário.
 */
export async function criarComentario({
  aulaId,
  autorId,
  texto,
  paiId,
}: {
  aulaId: string;
  autorId: string;
  texto: string;
  paiId?: string;
}) {
  const aula = await db.aula.findUnique({ where: { id: aulaId }, select: { autorId: true, bloqueada: true } });
  if (!aula || aula.bloqueada) throw new Error("Aula não encontrada");

  // Respostas ficam sempre na conversa do comentário principal (um nível).
  let paiPrincipal: { id: string; autorId: string } | null = null;
  if (paiId) {
    const pai = await db.comentario.findFirst({
      where: { id: paiId, aulaId },
      select: { id: true, autorId: true, paiId: true },
    });
    if (!pai) throw new Error("Comentário não encontrado");
    paiPrincipal = pai.paiId
      ? await db.comentario.findUniqueOrThrow({ where: { id: pai.paiId }, select: { id: true, autorId: true } })
      : pai;
    // Quem é respondido diretamente é o autor do comentário clicado, mesmo dentro da conversa.
    paiPrincipal = { id: paiPrincipal.id, autorId: pai.autorId };
  }

  const comentario = await db.comentario.create({
    data: { aulaId, autorId, texto, paiId: paiPrincipal?.id ?? null },
  });

  const avisos = new Map<string, "COMENTARIO_NA_AULA" | "RESPOSTA_AO_COMENTARIO">();
  if (paiPrincipal && paiPrincipal.autorId !== autorId) avisos.set(paiPrincipal.autorId, "RESPOSTA_AO_COMENTARIO");
  if (aula.autorId && aula.autorId !== autorId && !avisos.has(aula.autorId)) avisos.set(aula.autorId, "COMENTARIO_NA_AULA");

  if (avisos.size) {
    await db.notificacao.createMany({
      data: [...avisos].map(([usuarioId, tipo]) => ({ usuarioId, tipo, autorId, aulaId, comentarioId: comentario.id })),
    });
  }
  return comentario;
}

// ---------------------------------------------------------------------------
// Notificações
// ---------------------------------------------------------------------------

export type CategoriaAviso =
  | "comentarios"
  | "bloqueio"
  | "desbloqueio"
  | "mensagens"
  | "salva_bloqueada"
  | "salva_desbloqueada"
  | "excluida"
  | "denuncia"
  | "denuncia_analisada"
  | "adaptada"
  | "relato"
  | "nova_aula_seguido"
  | "novo_seguidor";

export type GrupoNotificacao = {
  chave: string;
  categoria: CategoriaAviso;
  /** Vazio quando a aula foi excluída. */
  aulaId: string | null;
  titulo: string;
  quantidade: number;
  pessoas: string[];
  /** Quantos dos avisos de comentário são respostas a você. */
  respostas: number;
  ultima: Date;
  quando: string;
  /** Para onde o aviso leva (já no comentário ou na conversa de moderação). */
  link: string;
};

const CATEGORIA: Record<string, CategoriaAviso> = {
  COMENTARIO_NA_AULA: "comentarios",
  RESPOSTA_AO_COMENTARIO: "comentarios",
  AULA_BLOQUEADA: "bloqueio",
  AULA_DESBLOQUEADA: "desbloqueio",
  MENSAGEM_MODERACAO: "mensagens",
  AULA_SALVA_BLOQUEADA: "salva_bloqueada",
  AULA_SALVA_DESBLOQUEADA: "salva_desbloqueada",
  AULA_EXCLUIDA: "excluida",
  DENUNCIA_RECEBIDA: "denuncia",
  DENUNCIA_ANALISADA: "denuncia_analisada",
  AULA_ADAPTADA: "adaptada",
  RELATO_EXECUCAO: "relato",
  NOVA_AULA_SEGUIDO: "nova_aula_seguido",
  NOVO_SEGUIDOR: "novo_seguidor",
};

function linkDoAviso(categoria: CategoriaAviso, aulaId: string | null, comentarioId: string | null) {
  if (!aulaId) return "/pastas";
  switch (categoria) {
    case "comentarios":
      return comentarioId ? `/aulas/${aulaId}#comentario-${comentarioId}` : `/aulas/${aulaId}`;
    case "bloqueio":
    case "mensagens":
      return `/aulas/${aulaId}#moderacao`;
    case "salva_bloqueada":
      return "/pastas";
    case "denuncia":
      return "/admin/denuncias";
    case "denuncia_analisada":
      return "/avisos";
    case "relato":
      return `/aulas/${aulaId}#relatos`;
    default:
      return `/aulas/${aulaId}`;
  }
}

/** Avisos não lidos agrupados por aula e tipo (o mais recente primeiro). Bloqueios aparecem antes de tudo. */
export async function avisosNaoLidos(usuarioId: string): Promise<GrupoNotificacao[]> {
  const lista = await db.notificacao.findMany({
    where: { usuarioId, lida: false },
    orderBy: { criadoEm: "desc" },
    take: 200,
    select: {
      tipo: true,
      id: true,
      aulaId: true,
      tituloAula: true,
      comentarioId: true,
      criadoEm: true,
      aula: { select: { titulo: true } },
      autor: { select: { id: true, name: true } },
    },
  });
  const grupos = new Map<string, GrupoNotificacao>();
  for (const n of lista) {
    const categoria = CATEGORIA[n.tipo];
    // Avisos de aula excluída não têm mais a aula: cada um fica sozinho.
    const chave = categoria === "novo_seguidor" ? categoria : n.aulaId ? `${n.aulaId}:${categoria}` : n.id;
    const g = grupos.get(chave) ?? {
      chave,
      categoria,
      aulaId: n.aulaId,
      // Em "adaptou sua aula", o título é o da aula original (guardado no aviso); o link leva à adaptação.
      titulo: (categoria === "adaptada" ? n.tituloAula : null) ?? n.aula?.titulo ?? n.tituloAula ?? "uma aula",
      quantidade: 0,
      pessoas: [],
      respostas: 0,
      ultima: n.criadoEm,
      quando: tempoRelativo(n.criadoEm),
      link: categoria === "novo_seguidor" ? `/professores/${n.autor.id}` : linkDoAviso(categoria, n.aulaId, n.comentarioId),
    };
    g.quantidade++;
    if (n.tipo === "RESPOSTA_AO_COMENTARIO") g.respostas++;
    if (!g.pessoas.includes(n.autor.name)) g.pessoas.push(n.autor.name);
    grupos.set(chave, g);
  }
  const prioridade = (g: GrupoNotificacao) =>
    g.categoria === "bloqueio" ? 0 : g.categoria === "mensagens" || g.categoria === "denuncia" ? 1 : 2;
  return [...grupos.values()].sort((a, b) => prioridade(a) - prioridade(b) || b.ultima.getTime() - a.ultima.getTime());
}

export const contarAvisos = (usuarioId: string) => db.notificacao.count({ where: { usuarioId, lida: false } });

/** "Rafael", "Rafael e Luíza", "Rafael e mais 2 pessoas". */
export function quemComentou(pessoas: string[]) {
  const primeiro = (n: string) => n.split(" ")[0];
  if (pessoas.length === 1) return primeiro(pessoas[0]);
  if (pessoas.length === 2) return `${primeiro(pessoas[0])} e ${primeiro(pessoas[1])}`;
  return `${primeiro(pessoas[0])} e mais ${pessoas.length - 1} pessoas`;
}
