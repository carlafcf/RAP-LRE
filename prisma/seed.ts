import "dotenv/config";
import { db } from "../src/lib/db";

/** Disciplinas e conteúdos iniciais (já aprovados). O admin pode alterar depois. */
const CATALOGO: Record<string, string[]> = {
  Computação: ["Lógica", "Condição", "Repetição", "Variáveis", "Funções", "Depuração", "Pensamento computacional", "IA e visão computacional", "Cultura digital e ética"],
  Matemática: ["Operações", "Frações e porcentagem", "Proporção", "Medidas", "Ângulos", "Plano cartesiano", "Estatística", "Funções", "Trigonometria", "Probabilidade"],
  Ciências: ["Energia", "Circuitos simples", "Sensores", "Forças e movimento", "Máquinas simples", "Luz e cor", "Som", "Sustentabilidade"],
  Física: ["Cinemática", "Leis de Newton", "Energia e trabalho", "Eletricidade", "Eletromagnetismo e motores", "Ondas"],
  Química: ["Pilhas e baterias", "Materiais", "Sensores químicos"],
  Biologia: ["Sentidos e sistema nervoso", "Biomimética", "Monitoramento ambiental"],
  Geografia: ["Mobilidade urbana", "Cartografia", "GPS", "Clima", "Agricultura e tecnologia"],
  Arte: ["Arte cinética", "Design e prototipagem", "Música com robôs", "Desenho técnico"],
  Português: ["Textos instrucionais", "Relatório técnico", "Apresentação oral", "Argumentação"],
  Inglês: ["Vocabulário técnico", "Leitura de documentação"],
  "Educação Física": ["Coordenação", "Competições de robôs"],
  História: ["História da tecnologia", "Revolução Industrial e automação"],
  Eletrônica: ["Componentes", "Lei de Ohm", "Protoboard", "Sinais", "Microcontroladores", "Sensores e atuadores", "Motores", "Alimentação"],
  "Mecânica e Mecatrônica": ["Engrenagens", "Estruturas", "Cinemática de robôs", "Controle PID", "Impressão 3D"],
  "Automação Industrial": ["Controle de processos", "CLP", "Robôs industriais", "IoT", "Redes"],
};

/**
 * Roda a cada publicação (veja `vercel-build`), por isso só age em banco vazio:
 * - sem disciplinas: cadastra o catálogo inicial (o admin pode mudar depois sem que volte);
 * - aula de exemplo: só com SEED_EXEMPLO=1 (útil em desenvolvimento).
 */
async function main() {
  if ((await db.disciplina.count()) > 0) {
    console.log("Disciplinas já cadastradas; catálogo inicial ignorado.");
  } else for (const [disciplina, conteudos] of Object.entries(CATALOGO)) {
    await db.disciplina.upsert({
      where: { nome: disciplina },
      update: {},
      create: {
        nome: disciplina,
        conteudos: { create: conteudos.map((nome) => ({ nome })) },
      },
    });
  }
  console.log(`Disciplinas: ${await db.disciplina.count()}, conteúdos: ${await db.conteudo.count()}.`);

  if (process.env.SEED_EXEMPLO !== "1" || (await db.aula.count()) > 0) return;

  const mat = await db.disciplina.findUniqueOrThrow({ where: { nome: "Matemática" }, include: { conteudos: true } });
  const geo = await db.disciplina.findUniqueOrThrow({ where: { nome: "Geografia" }, include: { conteudos: true } });
  await db.aula.create({
    data: {
      titulo: "Semáforo inteligente com Arduino",
      objetivo: "Compreender sequências temporizadas e relacionar a programação a um problema real de mobilidade urbana.",
      contextualizacao:
        "Cruzamentos movimentados precisam de semáforos bem temporizados. Como decidir quanto tempo cada cor fica acesa?",
      descricaoAtividade: `O robô controla um semáforo de três LEDs, trocando verde → amarelo → vermelho.
1. Montagem do circuito na protoboard (30 min).
2. Programação da sequência com tempos diferentes para cada cor (40 min).
3. Desafio: botão de pedestre que antecipa o vermelho (20 min).`,
      kits: ["Arduino Uno"],
      linguagem: "C++ (Arduino)",
      componentesRobo: ["1 Arduino Uno por grupo", "3 LEDs (vermelho, amarelo, verde)", "3 resistores de 220 Ω", "Protoboard e jumpers"],
      materiais: ["1 botão (para o desafio do pedestre)", "Carrinhos de brinquedo para simular o cruzamento"],
      disciplinas: { connect: [{ id: mat.id }, { id: geo.id }] },
      conteudos: {
        connect: [
          mat.conteudos.find((c) => c.nome === "Proporção")!,
          geo.conteudos.find((c) => c.nome === "Mobilidade urbana")!,
        ].map(({ id }) => ({ id })),
      },
    },
  });
  console.log("Aula de exemplo criada.");
}

main().finally(() => db.$disconnect());
