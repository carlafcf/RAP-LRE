import "dotenv/config";
import { db } from "../src/lib/db";

async function main() {
  const existe = await db.aula.count();
  if (existe > 0) return console.log("Banco já possui aulas; seed ignorado.");

  await db.aula.create({
    data: {
      titulo: "Semáforo inteligente com Arduino",
      resumo:
        "Os alunos montam um semáforo com LEDs e programam a troca de cores, discutindo sequências e temporização.",
      nivel: "FUNDAMENTAL_II",
      duracaoMinutos: 100,
      plataforma: "Arduino Uno",
      objetivos: [
        "Compreender o funcionamento de um circuito simples com LEDs",
        "Programar uma sequência temporizada",
        "Relacionar a solução a um problema real de mobilidade urbana",
      ],
      materiais: [
        "1 Arduino Uno por grupo",
        "3 LEDs (vermelho, amarelo, verde) por grupo",
        "3 resistores de 220 Ω por grupo",
        "Protoboard e jumpers",
      ],
      roteiro: `1. Abertura (10 min): como funciona um semáforo?
2. Montagem do circuito (30 min): LEDs e resistores na protoboard.
3. Programação (40 min): digitalWrite e delay para a sequência verde → amarelo → vermelho.
4. Desafio (15 min): adicionar um botão de pedestre.
5. Fechamento (5 min): cada grupo apresenta sua solução.`,
      avaliacao: "Observação da montagem, funcionamento do semáforo e explicação do código pelo grupo.",
      palavrasChave: ["arduino", "led", "semáforo", "programação"],
      origem: "MANUAL",
    },
  });
  console.log("Aula de exemplo criada.");
}

main().finally(() => db.$disconnect());
