import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { DisciplinaComConteudos, RascunhoAula } from "./aulas";
import { ANOS_ESCOLARES } from "./anos-escolares";
import { COMPETICOES } from "./competicoes";

const client = new Anthropic(); // lê ANTHROPIC_API_KEY do ambiente

const SISTEMA = `Você é um especialista em educação em robótica que cria planos de aula para professores brasileiros.
Escreva em português do Brasil, alinhado à BNCC quando fizer sentido.
As aulas devem ser práticas, seguras e viáveis em uma escola real.
Use o kit/controlador e a linguagem de programação informados pelo professor; se não forem informados, sugira opções comuns e acessíveis.
Ao relacionar disciplinas e conteúdos, use apenas os identificadores da lista fornecida e escolha só os que têm relação real com a aula.
Indique os anos escolares para os quais a aula é adequada, a duração total em minutos e quantos alunos por kit.
Só marque uma competição de robótica se a atividade realmente treinar habilidades cobradas nela; na dúvida, deixe vazio.`;

const CODIGOS_ANOS = ANOS_ESCOLARES.map((a) => a.codigo) as [string, ...string[]];
const CODIGOS_COMPETICOES = COMPETICOES.map((c) => c.codigo) as [string, ...string[]];
const legendaAnos = ANOS_ESCOLARES.map((a) => `${a.codigo} = ${a.rotulo}`).join("; ");
const legendaCompeticoes = COMPETICOES.map((c) => `${c.codigo} = ${c.nome}`).join("; ");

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
  componentesRobo: z.array(z.string()).describe("Peças e componentes do robô (motores, sensores, rodas, placa...), um por item, com quantidades"),
  materiais: z.array(z.string()).describe("Materiais da atividade fora o robô (objetos da arena, blocos coloridos, caixas, fita, papelaria...), um por item, com quantidades"),
  disciplinaIds: z.array(z.string()).describe("Identificadores das disciplinas relacionadas"),
  conteudoIds: z.array(z.string()).describe("Identificadores dos conteúdos relacionados"),
  anosEscolares: z.array(z.enum(CODIGOS_ANOS)).describe(`Anos escolares indicados. Códigos: ${legendaAnos}`),
  duracaoMinutos: z.number().int().describe("Duração total da aula em minutos (entre 20 e 300)"),
  alunosPorKit: z.number().int().describe("Quantos alunos trabalham juntos em cada kit/robô (entre 1 e 8)"),
  competicoes: z.array(z.enum(CODIGOS_COMPETICOES)).describe(`Competições para as quais a aula prepara (pode ser vazio). Códigos: ${legendaCompeticoes}`),
});

export type PedidoAula = {
  tema: string;
  kits?: string;
  linguagem?: string;
  observacoes?: string;
};

export class ErroGeracao extends Error {}

function catalogoTexto(disciplinas: DisciplinaComConteudos[]) {
  const catalogo = disciplinas
    .map((d) => `- ${d.nome} [${d.id}]${d.conteudos.map((c) => `\n  - ${c.nome} [${c.id}]`).join("")}`)
    .join("\n");
  return catalogo
    ? `Disciplinas e conteúdos cadastrados (identificador entre colchetes):\n${catalogo}`
    : "Ainda não há disciplinas cadastradas; deixe disciplinaIds e conteudoIds vazios.";
}

/** Chama o Claude com saída estruturada e devolve o rascunho já validado contra o catálogo. */
async function pedirRascunho(prompt: string, disciplinas: DisciplinaComConteudos[]): Promise<RascunhoAula> {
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
    duracaoMinutos: Math.min(600, Math.max(5, r.duracaoMinutos)),
    alunosPorKit: Math.min(60, Math.max(1, r.alunosPorKit)),
    conteudoIds: r.conteudoIds.filter((id) => validosC.has(id)),
  };
}

/** Pede ao Claude um rascunho de plano de aula, para o professor revisar e completar. */
export async function gerarRascunho(pedido: PedidoAula, disciplinas: DisciplinaComConteudos[]): Promise<RascunhoAula> {
  const prompt = [
    `Crie uma aula de robótica sobre: ${pedido.tema}`,
    pedido.kits ? `Kit/controlador que o professor usa: ${pedido.kits}` : null,
    pedido.linguagem ? `Linguagem de programação: ${pedido.linguagem}` : null,
    pedido.observacoes ? `Observações do professor: ${pedido.observacoes}` : null,
    catalogoTexto(disciplinas),
  ]
    .filter(Boolean)
    .join("\n\n");
  return pedirRascunho(prompt, disciplinas);
}

export type PedidoAdaptacao = {
  kits?: string;
  linguagem?: string;
  anos?: string;
  duracaoMinutos?: number;
  observacoes?: string;
};

export type AulaOriginal = {
  titulo: string;
  objetivo: string | null;
  contextualizacao: string | null;
  descricaoAtividade: string | null;
  kits: string[];
  linguagem: string | null;
  componentesRobo: string[];
  materiais: string[];
  anos: string;
  duracaoMinutos: number | null;
  alunosPorKit: number | null;
};

/** Adapta uma aula existente para outra realidade (outro kit, linguagem, ano, tempo...), mantendo a ideia central. */
export async function gerarAdaptacao(
  original: AulaOriginal,
  pedido: PedidoAdaptacao,
  disciplinas: DisciplinaComConteudos[],
): Promise<RascunhoAula> {
  const plano = [
    `Título: ${original.titulo}`,
    original.objetivo && `Objetivo: ${original.objetivo}`,
    original.contextualizacao && `Contextualização: ${original.contextualizacao}`,
    original.descricaoAtividade && `Descrição da atividade:\n${original.descricaoAtividade}`,
    original.kits.length && `Kit(s): ${original.kits.join(", ")}`,
    original.linguagem && `Linguagem: ${original.linguagem}`,
    original.componentesRobo.length && `Componentes do robô: ${original.componentesRobo.join("; ")}`,
    original.materiais.length && `Materiais da atividade: ${original.materiais.join("; ")}`,
    original.anos && `Anos escolares: ${original.anos}`,
    original.duracaoMinutos && `Duração: ${original.duracaoMinutos} min`,
    original.alunosPorKit && `Alunos por kit: ${original.alunosPorKit}`,
  ]
    .filter(Boolean)
    .join("\n");

  const mudancas = [
    pedido.kits && `- Kit/controlador disponível: ${pedido.kits}`,
    pedido.linguagem && `- Linguagem de programação: ${pedido.linguagem}`,
    pedido.anos && `- Turma: ${pedido.anos}`,
    pedido.duracaoMinutos && `- Tempo disponível: ${pedido.duracaoMinutos} minutos`,
    pedido.observacoes && `- Outras observações: ${pedido.observacoes}`,
  ]
    .filter(Boolean)
    .join("\n");

  const prompt = `Adapte o plano de aula de robótica abaixo, de outro professor, para a realidade descrita.
Mantenha a ideia central e os objetivos de aprendizagem, mas reescreva o que for preciso: montagem, programação
(comandos e trechos de código na nova linguagem), componentes do robô, materiais da atividade, tempos de cada etapa e nível de linguagem para a turma.
Não invente que a aula já foi testada. O título deve indicar a adaptação de forma natural.

<plano_original>
${plano}
</plano_original>

<adaptacao_pedida>
${mudancas || "- Sem mudanças específicas: melhore a clareza e o passo a passo, mantendo kit e linguagem."}
</adaptacao_pedida>

${catalogoTexto(disciplinas)}`;
  return pedirRascunho(prompt, disciplinas);
}

// ---------------------------------------------------------------------------
// Código a partir da lógica
// ---------------------------------------------------------------------------

const CodigoIaSchema = z.object({
  codigo: z
    .string()
    .describe("Programa completo, pronto para copiar, com comentários em português explicando cada parte"),
  observacoes: z
    .string()
    .describe("Até 3 frases curtas para o professor: o que conferir no robô antes da aula (portas, nomes de motores, calibração)"),
});

export type PedidoCodigo = {
  titulo: string;
  linguagem: string;
  kits: string[];
  componentesRobo: string[];
  regras: string[];
  descricao: string;
};

/** Escreve o programa do robô a partir da lógica em regras (e/ou da descrição em palavras) do professor. */
export async function gerarCodigo(pedido: PedidoCodigo): Promise<{ codigo: string; observacoes: string }> {
  const blocos = /bloco|scratch|makecode|mblock|spike/i.test(pedido.linguagem) && !/python|javascript/i.test(pedido.linguagem);
  const prompt = [
    `Escreva o programa de um robô para a aula "${pedido.titulo}".`,
    `Linguagem: ${pedido.linguagem}`,
    pedido.kits.length ? `Kit/controlador: ${pedido.kits.join(", ")}` : "Kit/controlador não informado: escolha o mais comum para a linguagem.",
    pedido.componentesRobo.length ? `Componentes do robô: ${pedido.componentesRobo.join("; ")}` : null,
    pedido.regras.length
      ? `Lógica definida pelo professor (o robô confere as regras sem parar, de cima para baixo, e executa a primeira que valer; "Senão" vale quando nenhuma regra vale):\n${pedido.regras.join("\n")}`
      : null,
    pedido.descricao ? `Descrição do professor, com as palavras dele:\n${pedido.descricao}` : null,
    `Regras para o código:
- Siga exatamente a lógica do professor, na mesma ordem de prioridade das regras. Não acrescente comportamentos.
- Use um laço infinito que confere as regras continuamente.
- Coloque no início as portas/pinos e nomes de motores e sensores como constantes, com um comentário "ajuste se o seu robô estiver ligado diferente".
- Comente em português, de forma simples, para um professor que entende a lógica mas não a sintaxe.
- Velocidades e tempos não informados: use valores moderados e seguros para sala de aula.${
      blocos
        ? `
- A linguagem é de blocos: em vez de código, escreva o passo a passo para montar os blocos, um bloco por linha, com recuo mostrando o que fica dentro de cada bloco (ex.: "para sempre" > "se ... então"), usando os nomes dos blocos como aparecem na ferramenta.`
        : ""
    }`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const resposta = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    output_config: { effort: "medium", format: betaZodOutputFormat(CodigoIaSchema) },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system:
      "Você é um professor de robótica educacional experiente que escreve programas simples, corretos e bem comentados para kits usados em escolas brasileiras (LEGO SPIKE/EV3, Arduino, micro:bit, ESP32, Raspberry Pi).",
    messages: [{ role: "user", content: prompt }],
  });

  if (resposta.stop_reason === "refusal") throw new ErroGeracao("A IA não pôde gerar este código. Revise a lógica e tente de novo.");
  if (resposta.stop_reason === "max_tokens" || !resposta.parsed_output) {
    throw new ErroGeracao("A resposta da IA veio incompleta. Tente novamente.");
  }
  return resposta.parsed_output;
}
