import { z } from "zod";
import { db } from "./db";
import { idYoutube, linkCanonico } from "./videos";
import { ehAno } from "./anos-escolares";
import { ehCompeticao } from "./competicoes";
import { NIVEIS } from "./dificuldade";

/** URL aceita para links e arquivos: http(s) externo ou arquivo salvo localmente. */
const Url = z
  .string()
  .trim()
  .refine((u) => /^https?:\/\//i.test(u) || u.startsWith("/api/arquivos/"), "Link inválido");

const UrlOpcional = z.union([z.literal(""), Url]).transform((u) => u || null);

const Imagem = z.object({ url: Url, nome: z.string().max(200) });

const textoOpcional = z
  .string()
  .trim()
  .transform((t) => t || null);

/** Nível de dificuldade ("" vira vazio). */
const Nivel = z
  .union([z.literal(""), z.enum(NIVEIS.map((n) => n.codigo) as [string, ...string[]])])
  .transform((v) => (v || null) as (typeof NIVEIS)[number]["codigo"] | null);

/** Número inteiro opcional vindo do formulário ("" vira vazio). */
function numeroOpcional(min: number, max: number, mensagem: string) {
  return z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
    z.number().int(mensagem).min(min, mensagem).max(max, mensagem).nullable(),
  );
}

/** Dados de um plano de aula, como chegam do formulário. Só o título é obrigatório. */
export const AulaFormSchema = z.object({
  titulo: z.string().trim().min(3, "Informe o título (mínimo de 3 caracteres)"),
  objetivo: textoOpcional,
  contextualizacao: textoOpcional,
  descricaoAtividade: textoOpcional,
  disciplinaIds: z.array(z.string()),
  conteudoIds: z.array(z.string()),
  fotosRobo: z.array(Imagem),
  manualUrl: UrlOpcional,
  kits: z.array(z.string().trim()).transform((l) => l.filter(Boolean)),
  linguagem: textoOpcional,
  codigoUrl: UrlOpcional,
  codigoTexto: z
    .string()
    .max(60000, "O código ficou grande demais (máximo de 60 mil caracteres). Use um link ou arquivo.")
    .transform((v) => (v.trim() ? v.replace(/\s+$/, "") : null)),
  codigoIa: z.boolean(),
  fotosAtividade: z.array(Imagem),
  componentesRobo: z.array(z.string().trim()).transform((l) => l.filter(Boolean)),
  materiais: z.array(z.string().trim()).transform((l) => l.filter(Boolean)),
  videos: z
    .array(z.string().trim())
    .transform((l) => l.filter(Boolean))
    .refine((l) => l.every((v) => idYoutube(v)), "Use apenas links de vídeos do YouTube")
    .transform((l) => [...new Set(l.map((v) => linkCanonico(idYoutube(v)!)))].slice(0, 10)),
  anosEscolares: z.array(z.string()).transform((l) => [...new Set(l.filter(ehAno))]),
  duracaoMinutos: numeroOpcional(5, 600, "A duração deve ficar entre 5 e 600 minutos"),
  alunosPorKit: numeroOpcional(1, 60, "Alunos por kit deve ficar entre 1 e 60"),
  competicoes: z.array(z.string()).transform((l) => [...new Set(l.filter(ehCompeticao))]),
  dificuldadeMontagem: Nivel,
  dificuldadeProgramacao: Nivel,
  baseadaEm: z.string().trim().max(300, "O crédito (\"baseada em\") deve ter no máximo 300 caracteres").transform((t) => t || null),
  baseadaEmUrl: z
    .union([z.literal(""), z.string().trim().regex(/^https?:\/\/\S+$/i, "O link de \"baseada em\" é inválido (use um endereço começando com https://)")])
    .transform((u) => u || null),
});

export type AulaForm = z.input<typeof AulaFormSchema>;

/** Valores iniciais do formulário (vazio, ou um rascunho gerado pela IA). */
export type RascunhoAula = Partial<
  Pick<
    AulaForm,
    | "titulo"
    | "objetivo"
    | "contextualizacao"
    | "descricaoAtividade"
    | "disciplinaIds"
    | "conteudoIds"
    | "kits"
    | "linguagem"
    | "componentesRobo"
    | "materiais"
  >
> & {
  anosEscolares?: string[];
  duracaoMinutos?: number | null;
  alunosPorKit?: number | null;
  competicoes?: string[];
};

export type DisciplinaComConteudos = {
  id: string;
  nome: string;
  conteudos: { id: string; nome: string }[];
};

/** Disciplinas e conteúdos aprovados, para escolha nos formulários e filtros. */
export async function disciplinasAprovadas(): Promise<DisciplinaComConteudos[]> {
  return db.disciplina.findMany({
    where: { status: "APROVADA" },
    orderBy: { nome: "asc" },
    select: {
      id: true,
      nome: true,
      conteudos: { where: { status: "APROVADA" }, orderBy: { nome: "asc" }, select: { id: true, nome: true } },
    },
  });
}

/** Converte texto com um item por linha em lista. */
export function linhas(texto: FormDataEntryValue | null): string[] {
  return String(texto ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

/**
 * Fotos (URLs) e vídeos de uma aula. Na adaptação, eles são copiados da original e já têm a
 * autorização de uso de imagem dada pelo autor dela: só o que o professor adicionar pede confirmação.
 */
export async function midiaDaAula(aulaId: string): Promise<string[]> {
  const aula = await db.aula.findUnique({ where: { id: aulaId }, select: { videos: true, arquivos: { select: { url: true } } } });
  return aula ? [...aula.arquivos.map((a) => a.url), ...aula.videos] : [];
}
