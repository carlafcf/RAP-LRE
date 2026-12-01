import { z } from "zod";
import { db } from "./db";
import { idYoutube, linkCanonico } from "./videos";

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
  fotosAtividade: z.array(Imagem),
  materiais: z.array(z.string().trim()).transform((l) => l.filter(Boolean)),
  videos: z
    .array(z.string().trim())
    .transform((l) => l.filter(Boolean))
    .refine((l) => l.every((v) => idYoutube(v)), "Use apenas links de vídeos do YouTube")
    .transform((l) => [...new Set(l.map((v) => linkCanonico(idYoutube(v)!)))].slice(0, 10)),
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
    | "materiais"
  >
>;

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
