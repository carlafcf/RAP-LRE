import { z } from "zod";

export const NIVEIS = [
  "EDUCACAO_INFANTIL",
  "FUNDAMENTAL_I",
  "FUNDAMENTAL_II",
  "ENSINO_MEDIO",
  "TECNICO",
] as const;

export type Nivel = (typeof NIVEIS)[number];

export const ROTULO_NIVEL: Record<Nivel, string> = {
  EDUCACAO_INFANTIL: "Educação Infantil",
  FUNDAMENTAL_I: "Ensino Fundamental I",
  FUNDAMENTAL_II: "Ensino Fundamental II",
  ENSINO_MEDIO: "Ensino Médio",
  TECNICO: "Ensino Técnico",
};

/** Campos de uma aula, usados tanto no cadastro manual quanto na geração por IA. */
export const AulaSchema = z.object({
  titulo: z.string().min(3).describe("Título curto e atrativo da aula"),
  resumo: z.string().min(10).describe("Resumo de 2 a 3 frases sobre o que os alunos farão"),
  nivel: z.enum(NIVEIS).describe("Etapa de ensino"),
  duracaoMinutos: z.number().int().min(10).max(600).describe("Duração total em minutos"),
  plataforma: z.string().describe("Kit ou plataforma de robótica usada (ex.: LEGO SPIKE, Arduino)"),
  objetivos: z.array(z.string()).describe("Objetivos de aprendizagem"),
  materiais: z.array(z.string()).describe("Materiais necessários, com quantidades"),
  roteiro: z
    .string()
    .describe("Roteiro passo a passo em Markdown, com tempos de cada etapa"),
  avaliacao: z.string().describe("Como o professor avalia a aprendizagem"),
  palavrasChave: z.array(z.string()).describe("Palavras-chave para busca"),
});

export type DadosAula = z.infer<typeof AulaSchema>;

/** Converte texto com um item por linha em lista. */
export function linhas(texto: FormDataEntryValue | null): string[] {
  return String(texto ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}
