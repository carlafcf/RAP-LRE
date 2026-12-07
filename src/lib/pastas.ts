import { db } from "./db";

export const PASTA_PADRAO = "Favoritos";
export const TAMANHO_MAXIMO_NOME_PASTA = 60;

/** Todo professor tem ao menos a pasta "Favoritos" (criada na primeira vez que precisa). */
export async function garantirPastaPadrao(usuarioId: string) {
  const existe = await db.pasta.findFirst({ where: { usuarioId }, select: { id: true } });
  if (!existe) {
    await db.pasta.upsert({
      where: { usuarioId_nome: { usuarioId, nome: PASTA_PADRAO } },
      update: {},
      // Criada automaticamente: começa privada (o professor pode torná-la pública).
      create: { usuarioId, nome: PASTA_PADRAO, publica: false },
    });
  }
}

export type PastaParaAula = { id: string; nome: string; contem: boolean; total: number };

/** Pastas do professor, marcando em quais a aula já está. */
export async function pastasParaAula(usuarioId: string, aulaId: string): Promise<PastaParaAula[]> {
  await garantirPastaPadrao(usuarioId);
  const pastas = await db.pasta.findMany({
    where: { usuarioId },
    orderBy: { criadoEm: "asc" },
    select: {
      id: true,
      nome: true,
      _count: { select: { itens: true } },
      itens: { where: { aulaId }, select: { aulaId: true } },
    },
  });
  return pastas.map((p) => ({ id: p.id, nome: p.nome, contem: p.itens.length > 0, total: p._count.itens }));
}

/** Professores (exceto os indicados) que têm a aula em alguma pasta. */
export async function quemSalvou(aulaId: string, exceto: (string | null | undefined)[] = []) {
  const itens = await db.itemPasta.findMany({
    where: { aulaId },
    select: { pasta: { select: { usuarioId: true } } },
  });
  const fora = new Set(exceto.filter(Boolean));
  return [...new Set(itens.map((i) => i.pasta.usuarioId))].filter((id) => !fora.has(id));
}

export const normalizarNomePasta = (nome: string) => nome.trim().replace(/\s+/g, " ").slice(0, TAMANHO_MAXIMO_NOME_PASTA);
