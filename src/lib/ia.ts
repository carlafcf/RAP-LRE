import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { AulaSchema, ROTULO_NIVEL, type DadosAula, type Nivel } from "./aulas";

const client = new Anthropic(); // lê ANTHROPIC_API_KEY do ambiente

const SISTEMA = `Você é um especialista em educação em robótica que cria planos de aula para professores brasileiros.
Escreva em português do Brasil, alinhado à BNCC quando fizer sentido.
As aulas devem ser práticas, seguras e viáveis em uma escola real: indique materiais com quantidades,
tempos de cada etapa no roteiro e sugestões para turmas com poucos kits.`;

export type PedidoAula = {
  tema: string;
  nivel: Nivel;
  duracaoMinutos: number;
  plataforma?: string;
  observacoes?: string;
};

export class ErroGeracao extends Error {}

/** Pede ao Claude uma aula de robótica completa, no formato do repositório. */
export async function gerarAula(pedido: PedidoAula): Promise<DadosAula> {
  const prompt = [
    `Crie uma aula de robótica sobre: ${pedido.tema}`,
    `Etapa de ensino: ${ROTULO_NIVEL[pedido.nivel]}`,
    `Duração: ${pedido.duracaoMinutos} minutos`,
    pedido.plataforma ? `Plataforma/kit disponível: ${pedido.plataforma}` : null,
    pedido.observacoes ? `Observações do professor: ${pedido.observacoes}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const resposta = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    output_config: { effort: "medium", format: betaZodOutputFormat(AulaSchema) },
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
  return resposta.parsed_output;
}
