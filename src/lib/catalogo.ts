import { db } from "./db";

/** Erro com mensagem para mostrar ao usuário. */
export class ErroCatalogo extends Error {}

type Origem =
  | { tipo: "admin"; usuarioId: string }
  | { tipo: "proposta"; usuarioId: string };

function dadosOrigem(origem: Origem) {
  return origem.tipo === "admin"
    ? { status: "APROVADA" as const, propostoPorId: null, validadoPorId: origem.usuarioId, decididoEm: new Date(), decisaoVista: true }
    : { status: "PENDENTE" as const, propostoPorId: origem.usuarioId, validadoPorId: null, decididoEm: null, decisaoVista: true };
}

const normalizar = (nome: string) => nome.trim().replace(/\s+/g, " ");

/**
 * Cria uma disciplina (admin: já aprovada; professor: proposta pendente).
 * Se já existir uma com o mesmo nome e ela tiver sido recusada, a proposta é reaberta.
 */
export async function criarDisciplina(nomeBruto: string, origem: Origem) {
  const nome = normalizar(nomeBruto);
  if (nome.length < 2) throw new ErroCatalogo("Informe o nome da disciplina.");

  const existente = await db.disciplina.findFirst({ where: { nome: { equals: nome, mode: "insensitive" } } });
  if (existente && existente.status !== "RECUSADA") {
    throw new ErroCatalogo(
      existente.status === "APROVADA"
        ? `A disciplina "${existente.nome}" já existe.`
        : `A disciplina "${existente.nome}" já foi proposta e aguarda validação.`,
    );
  }
  const dados = { nome, motivoRecusa: null, ...dadosOrigem(origem) };
  return existente
    ? db.disciplina.update({ where: { id: existente.id }, data: dados })
    : db.disciplina.create({ data: dados });
}

/** Cria um conteúdo dentro de uma disciplina aprovada. Mesmas regras de `criarDisciplina`. */
export async function criarConteudo(disciplinaId: string, nomeBruto: string, origem: Origem) {
  const nome = normalizar(nomeBruto);
  if (nome.length < 2) throw new ErroCatalogo("Informe o nome do conteúdo.");

  const disciplina = await db.disciplina.findFirst({ where: { id: disciplinaId, status: "APROVADA" } });
  if (!disciplina) throw new ErroCatalogo("Escolha uma disciplina válida.");

  const existente = await db.conteudo.findFirst({
    where: { disciplinaId, nome: { equals: nome, mode: "insensitive" } },
  });
  if (existente && existente.status !== "RECUSADA") {
    throw new ErroCatalogo(
      existente.status === "APROVADA"
        ? `O conteúdo "${existente.nome}" já existe em ${disciplina.nome}.`
        : `O conteúdo "${existente.nome}" já foi proposto e aguarda validação.`,
    );
  }
  const dados = { nome, disciplinaId, motivoRecusa: null, ...dadosOrigem(origem) };
  return existente
    ? db.conteudo.update({ where: { id: existente.id }, data: dados })
    : db.conteudo.create({ data: dados });
}

/** Aprova ou recusa uma proposta pendente; quem propôs passa a ver o aviso no menu. */
export async function decidirProposta(
  tipo: "disciplina" | "conteudo",
  id: string,
  decisao: { aprovar: true } | { aprovar: false; motivo: string },
  moderadorId: string,
) {
  const data = {
    status: decisao.aprovar ? ("APROVADA" as const) : ("RECUSADA" as const),
    motivoRecusa: decisao.aprovar ? null : decisao.motivo.trim() || null,
    validadoPorId: moderadorId,
    decididoEm: new Date(),
    decisaoVista: false,
  };
  const where = { id, status: "PENDENTE" as const };
  const { count } =
    tipo === "disciplina"
      ? await db.disciplina.updateMany({ where, data })
      : await db.conteudo.updateMany({ where, data });
  if (count === 0) throw new ErroCatalogo("Esta proposta já foi decidida.");
}
