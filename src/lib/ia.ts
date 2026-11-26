import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { DisciplinaComConteudos, RascunhoAula } from "./aulas";

const client = new Anthropic(); // lê ANTHROPIC_API_KEY do ambiente

const SISTEMA = `Você é um especialista em educação em robótica que cria planos de aula para professores brasileiros.
Escreva em português do Brasil, alinhado à BNCC quando fizer sentido.
As aulas devem ser práticas, seguras e viáveis em uma escola real.
Use o kit/controlador e a linguagem de programação informados pelo professor; se não forem informados, sugira opções comuns e acessíveis.
Ao relacionar disciplinas e conteúdos, use apenas os identificadores da lista fornecida e escolha só os que têm relação real com a aula.`;

const RascunhoIaSchema = z.object({
  titulo: z.string().describe("Título curto e atrativo"),
  objetivo: z.string().describe("Objetivo de aprendizagem da aula"),
  contextualizacao: z
    .string()
    .describe("Contextualização: situação ou problema do mundo real que motiva a atividade"),
  descricaoAtividade: z
    .string()
    .describe("Descrição da atividade que o robô vai realizar e do passo a passo da aula, em Markdown"),
  kits: z.array(z.string()).describe("Kit(s) ou controlador(es) usados"),
  linguagem: z.string().describe("Linguagem de programação utilizada"),
  materiais: z.array(z.string()).describe("Materiais necessários, com quantidades"),
  disciplinaIds: z.array(z.string()).describe("Identificadores das disciplinas relacionadas"),
  conteudoIds: z.array(z.string()).describe("Identificadores dos conteúdos relacionados"),
});

export type PedidoAula = {
  tema: string;
  kits?: string;
  linguagem?: string;
  observacoes?: string;
};

export class ErroGeracao extends Error {}

/** Pede ao Claude um rascunho de plano de aula, para o professor revisar e completar. */
export async function gerarRascunho(
  pedido: PedidoAula,
  disciplinas: DisciplinaComConteudos[],
): Promise<RascunhoAula> {
  const catalogo = disciplinas
    .map((d) => `- ${d.nome} [${d.id}]${d.conteudos.map((c) => `\n  - ${c.nome} [${c.id}]`).join("")}`)
    .join("\n");

  const prompt = [
    `Crie uma aula de robótica sobre: ${pedido.tema}`,
    pedido.kits ? `Kit/controlador que o professor usa: ${pedido.kits}` : null,
    pedido.linguagem ? `Linguagem de programação: ${pedido.linguagem}` : null,
    pedido.observacoes ? `Observações do professor: ${pedido.observacoes}` : null,
    catalogo
      ? `Disciplinas e conteúdos cadastrados (identificador entre colchetes):\n${catalogo}`
      : "Ainda não há disciplinas cadastradas; deixe disciplinaIds e conteudoIds vazios.",
  ]
    .filter(Boolean)
    .join("\n\n");

  const resposta = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    output_config: { effort: "medium", format: betaZodOutputFormat(RascunhoIaSchema) },
    // Se o modelo principal recusar, a API tenta automaticamente um modelo alternativo.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SISTEMA,
    messages: [{ role: "user", content: prompt }],
  });

  if (resposta.stop_reason === "refusal") {
    throw new ErroGeracao("A IA não pôde gerar esta aula. Tente reformular o pedido.");
  }
  if (resposta.stop_reason === "max_tokens" || !resposta.parsed_output) {
    throw new ErroGeracao("A resposta da IA veio incompleta. Tente novamente.");
  }

  // Descarta identificadores que não existem no catálogo.
  const validasD = new Set(disciplinas.map((d) => d.id));
  const validosC = new Set(disciplinas.flatMap((d) => d.conteudos.map((c) => c.id)));
  const r = resposta.parsed_output;
  return {
    ...r,
    disciplinaIds: r.disciplinaIds.filter((id) => validasD.has(id)),
    conteudoIds: r.conteudoIds.filter((id) => validosC.has(id)),
  };
}
