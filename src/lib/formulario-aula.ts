// Estado do formulário do passo a passo de cadastro de aula.
import { LOGICA_VAZIA, normalizarLogica, type Logica } from "./logica";
import { ehNivel, type Nivel } from "./dificuldade";

// Fica fora do componente para ser usado também no servidor (rascunhos salvos).

type Arquivo = { url: string; nome?: string };
type ArquivoEnviado = { url: string; nome: string };

export type Rascunho = {
  titulo: string;
  objetivo: string;
  contextualizacao: string;
  disciplinaIds: string[];
  conteudoIds: string[];
  fotosRobo: ArquivoEnviado[];
  kits: string[];
  componentesRobo: string[];
  materiais: string[];
  manual: Arquivo;
  linguagem: string;
  codigo: Arquivo;
  logica: Logica;
  codigoTexto: string;
  codigoIa: boolean;
  descricaoAtividade: string;
  fotosAtividade: ArquivoEnviado[];
  videos: string[];
  anosEscolares: string[];
  /** Texto do campo (vazio = não informado). */
  duracaoMinutos: string;
  alunosPorKit: string;
  competicoes: string[];
  /** Nível de dificuldade ("" = não informado). */
  dificuldadeMontagem: Nivel | "";
  dificuldadeProgramacao: Nivel | "";
  /** Crédito: aula, vídeo ou material em que esta aula se baseou. */
  baseadaEm: string;
  baseadaEmUrl: string;
};

export const VAZIO: Rascunho = {
  titulo: "",
  objetivo: "",
  contextualizacao: "",
  disciplinaIds: [],
  conteudoIds: [],
  fotosRobo: [],
  kits: [],
  componentesRobo: [],
  materiais: [],
  manual: { url: "" },
  linguagem: "",
  codigo: { url: "" },
  logica: LOGICA_VAZIA,
  codigoTexto: "",
  codigoIa: false,
  descricaoAtividade: "",
  fotosAtividade: [],
  videos: [],
  anosEscolares: [],
  duracaoMinutos: "",
  alunosPorKit: "",
  competicoes: [],
  dificuldadeMontagem: "",
  dificuldadeProgramacao: "",
  baseadaEm: "",
  baseadaEmUrl: "",
};

const texto = (v: unknown, max = 20000) => (typeof v === "string" ? v.slice(0, max) : "");
const textos = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 100).map((x) => x.slice(0, 500)) : []);
const arquivo = (v: unknown): Arquivo => {
  const o = (v ?? {}) as Record<string, unknown>;
  return { url: texto(o.url, 2000), ...(typeof o.nome === "string" && { nome: texto(o.nome, 300) }) };
};
const arquivos = (v: unknown): ArquivoEnviado[] =>
  Array.isArray(v)
    ? v
        .map((x) => arquivo(x))
        .filter((a) => a.url)
        .slice(0, 30)
        .map((a) => ({ url: a.url, nome: a.nome ?? "" }))
    : [];

/** Converte dados vindos de fora (JSON salvo, requisição) para o formato do formulário, descartando o resto. */
export function normalizarRascunho(bruto: unknown): Rascunho {
  const o = (bruto && typeof bruto === "object" ? bruto : {}) as Record<string, unknown>;
  return {
    titulo: texto(o.titulo, 200),
    objetivo: texto(o.objetivo),
    contextualizacao: texto(o.contextualizacao),
    disciplinaIds: textos(o.disciplinaIds),
    conteudoIds: textos(o.conteudoIds),
    fotosRobo: arquivos(o.fotosRobo),
    kits: textos(o.kits),
    componentesRobo: textos(o.componentesRobo),
    materiais: textos(o.materiais),
    manual: arquivo(o.manual),
    linguagem: texto(o.linguagem, 200),
    codigo: arquivo(o.codigo),
    logica: normalizarLogica(o.logica),
    codigoTexto: texto(o.codigoTexto, 60000),
    codigoIa: o.codigoIa === true,
    descricaoAtividade: texto(o.descricaoAtividade),
    fotosAtividade: arquivos(o.fotosAtividade),
    videos: textos(o.videos),
    anosEscolares: textos(o.anosEscolares),
    duracaoMinutos: texto(o.duracaoMinutos, 4),
    alunosPorKit: texto(o.alunosPorKit, 3),
    competicoes: textos(o.competicoes),
    dificuldadeMontagem: ehNivel(o.dificuldadeMontagem) ? o.dificuldadeMontagem : "",
    dificuldadeProgramacao: ehNivel(o.dificuldadeProgramacao) ? o.dificuldadeProgramacao : "",
    baseadaEm: texto(o.baseadaEm, 300),
    baseadaEmUrl: texto(o.baseadaEmUrl, 2000),
  };
}

export const temConteudo = (r: Rascunho) => JSON.stringify(r) !== JSON.stringify(VAZIO);
