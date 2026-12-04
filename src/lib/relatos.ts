import { db } from "./db";
import { tempoRelativo } from "./tempo";

export const ROTULO_DIFICULDADE = {
  FACIL: "Mais fácil que o esperado",
  ADEQUADA: "Na medida certa",
  DIFICIL: "Mais difícil que o esperado",
} as const;
export type Dificuldade = keyof typeof ROTULO_DIFICULDADE;
export const ehDificuldade = (d: string): d is Dificuldade => d in ROTULO_DIFICULDADE;

export type RelatoVisivel = {
  usuarioId: string;
  nome: string;
  cidade: string | null;
  estado: string | null;
  relato: string | null;
  anoEscolar: string | null;
  duracaoReal: number | null;
  dificuldade: Dificuldade | null;
  quando: string;
};

/** Relatos de uma aula e um resumo deles (tempo médio real, dificuldade, anos em que foi aplicada). */
export async function relatosDaAula(aulaId: string) {
  const execucoes = await db.execucao.findMany({
    where: { aulaId },
    orderBy: [{ relatoEm: { sort: "desc", nulls: "last" } }, { criadoEm: "desc" }],
    select: {
      usuarioId: true,
      relato: true,
      anoEscolar: true,
      duracaoReal: true,
      dificuldade: true,
      relatoEm: true,
      criadoEm: true,
      usuario: { select: { name: true, cidade: true, estado: true } },
    },
  });
  const relatos: RelatoVisivel[] = execucoes
    .filter((e) => e.relatoEm)
    .map((e) => ({
      usuarioId: e.usuarioId,
      nome: e.usuario.name,
      cidade: e.usuario.cidade,
      estado: e.usuario.estado,
      relato: e.relato,
      anoEscolar: e.anoEscolar,
      duracaoReal: e.duracaoReal,
      dificuldade: e.dificuldade,
      quando: tempoRelativo(e.relatoEm!),
    }));

  const duracoes = relatos.map((r) => r.duracaoReal).filter((d): d is number => Boolean(d));
  const dificuldades = { FACIL: 0, ADEQUADA: 0, DIFICIL: 0 } as Record<Dificuldade, number>;
  for (const r of relatos) if (r.dificuldade) dificuldades[r.dificuldade]++;
  const anos = [...new Set(relatos.map((r) => r.anoEscolar).filter((a): a is string => Boolean(a)))];

  return {
    execucoes: execucoes.length,
    relatos,
    resumo: {
      duracaoMedia: duracoes.length ? Math.round(duracoes.reduce((a, b) => a + b, 0) / duracoes.length) : null,
      dificuldades,
      anos,
    },
  };
}
