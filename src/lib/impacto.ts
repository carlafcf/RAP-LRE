import { db } from "./db";
import { ESTADOS } from "./estados";

/** Posição de cada estado na "grade" do mapa do Brasil (coluna, linha), aproximando a geografia. */
export const GRADE_ESTADOS: Record<string, [number, number]> = {
  RR: [2, 0], AP: [3, 0],
  AM: [1, 1], PA: [2, 1], MA: [3, 1], CE: [4, 1], RN: [5, 1],
  AC: [0, 2], RO: [1, 2], TO: [2, 2], PI: [3, 2], PE: [4, 2], PB: [5, 2],
  MT: [1, 3], DF: [2, 3], BA: [3, 3], SE: [4, 3], AL: [5, 3],
  MS: [1, 4], GO: [2, 4], MG: [3, 4], ES: [4, 4],
  SP: [2, 5], RJ: [3, 5],
  PR: [2, 6],
  SC: [2, 7],
  RS: [2, 8],
};

export type Metrica = "professores" | "aulas" | "execucoes";
export const ROTULO_METRICA: Record<Metrica, string> = {
  professores: "Professores",
  aulas: "Aulas publicadas",
  execucoes: "Execuções em sala",
};

type Contagem = { chave: string; total: number };

const contar = (linhas: { chave: string | null; total: bigint | number }[]): Contagem[] =>
  linhas.filter((l) => l.chave).map((l) => ({ chave: l.chave!, total: Number(l.total) }));

/** Todos os números do painel de impacto. Aulas bloqueadas ficam de fora. */
export async function dadosDeImpacto() {
  const [
    aulas,
    professores,
    autores,
    execucoes,
    relatos,
    curtidas,
    comentarios,
    adaptacoes,
    profPorEstado,
    aulasPorEstado,
    execPorEstado,
    mensal,
    disciplinas,
    kits,
    linguagens,
    anos,
    competicoes,
  ] = await Promise.all([
    db.aula.count({ where: { bloqueada: false } }),
    db.user.count({ where: { perfilCompletoEm: { not: null } } }),
    db.user.count({ where: { aulas: { some: { bloqueada: false } } } }),
    db.execucao.count({ where: { aula: { bloqueada: false } } }),
    db.execucao.count({ where: { aula: { bloqueada: false }, relatoEm: { not: null } } }),
    db.curtida.count({ where: { aula: { bloqueada: false } } }),
    db.comentario.count({ where: { removido: false, aula: { bloqueada: false } } }),
    db.aula.count({ where: { bloqueada: false, adaptadaDeTitulo: { not: null } } }),
    db.$queryRaw<{ chave: string | null; total: bigint }[]>`
      SELECT estado AS chave, COUNT(*) AS total FROM usuario WHERE "perfilCompletoEm" IS NOT NULL GROUP BY estado`,
    db.$queryRaw<{ chave: string | null; total: bigint }[]>`
      SELECT u.estado AS chave, COUNT(*) AS total FROM "Aula" a JOIN usuario u ON u.id = a."autorId"
      WHERE NOT a.bloqueada GROUP BY u.estado`,
    db.$queryRaw<{ chave: string | null; total: bigint }[]>`
      SELECT u.estado AS chave, COUNT(*) AS total FROM "Execucao" e JOIN usuario u ON u.id = e."usuarioId"
      JOIN "Aula" a ON a.id = e."aulaId" WHERE NOT a.bloqueada GROUP BY u.estado`,
    // Últimos 12 meses (incluindo o atual), um registro por mês e série.
    db.$queryRaw<{ mes: string; serie: string; total: bigint }[]>`
      WITH meses AS (
        SELECT to_char(m, 'YYYY-MM') AS mes
        FROM generate_series(date_trunc('month', now()) - interval '11 months', date_trunc('month', now()), interval '1 month') AS m
      )
      SELECT meses.mes, s.serie, COUNT(x.mes) AS total
      FROM meses
      CROSS JOIN (VALUES ('aulas'), ('execucoes'), ('professores')) AS s(serie)
      LEFT JOIN (
        SELECT 'aulas' AS serie, to_char("criadoEm", 'YYYY-MM') AS mes FROM "Aula" WHERE NOT bloqueada
        UNION ALL SELECT 'execucoes', to_char(e."criadoEm", 'YYYY-MM') FROM "Execucao" e JOIN "Aula" a ON a.id = e."aulaId" WHERE NOT a.bloqueada
        UNION ALL SELECT 'professores', to_char("perfilCompletoEm", 'YYYY-MM') FROM usuario WHERE "perfilCompletoEm" IS NOT NULL
      ) AS x ON x.mes = meses.mes AND x.serie = s.serie
      GROUP BY meses.mes, s.serie ORDER BY meses.mes`,
    db.$queryRaw<{ chave: string; total: bigint }[]>`
      SELECT d.nome AS chave, COUNT(DISTINCT a.id) AS total
      FROM "Disciplina" d
      JOIN "Aula" a ON NOT a.bloqueada AND (
        EXISTS (SELECT 1 FROM "_AulaToDisciplina" ad WHERE ad."A" = a.id AND ad."B" = d.id)
        OR EXISTS (SELECT 1 FROM "_AulaToConteudo" ac JOIN "Conteudo" c ON c.id = ac."B" WHERE ac."A" = a.id AND c."disciplinaId" = d.id)
      )
      GROUP BY d.nome ORDER BY total DESC LIMIT 10`,
    db.$queryRaw<{ chave: string; total: bigint }[]>`
      SELECT k AS chave, COUNT(*) AS total FROM "Aula", unnest(kits) AS k WHERE NOT bloqueada GROUP BY k ORDER BY total DESC LIMIT 10`,
    db.$queryRaw<{ chave: string; total: bigint }[]>`
      SELECT linguagem AS chave, COUNT(*) AS total FROM "Aula" WHERE NOT bloqueada AND linguagem IS NOT NULL
      GROUP BY linguagem ORDER BY total DESC LIMIT 10`,
    db.$queryRaw<{ chave: string; total: bigint }[]>`
      SELECT ano AS chave, COUNT(*) AS total FROM "Aula", unnest("anosEscolares") AS ano WHERE NOT bloqueada GROUP BY ano`,
    db.$queryRaw<{ chave: string; total: bigint }[]>`
      SELECT c AS chave, COUNT(*) AS total FROM "Aula", unnest(competicoes) AS c WHERE NOT bloqueada GROUP BY c ORDER BY total DESC`,
  ]);

  const porEstado = (linhas: Contagem[]) => Object.fromEntries(linhas.map((l) => [l.chave, l.total]));
  const estados = {
    professores: porEstado(contar(profPorEstado)),
    aulas: porEstado(contar(aulasPorEstado)),
    execucoes: porEstado(contar(execPorEstado)),
  } as Record<Metrica, Record<string, number>>;

  const serie = (nome: string) =>
    mensal.filter((m) => m.serie === nome).map((m) => ({ mes: m.mes, total: Number(m.total) }));

  return {
    totais: { aulas, professores, autores, execucoes, relatos, curtidas, comentarios, adaptacoes },
    estados,
    estadosAlcancados: ESTADOS.filter((e) => estados.professores[e.uf] || estados.execucoes[e.uf]).length,
    mensal: { aulas: serie("aulas"), execucoes: serie("execucoes"), professores: serie("professores") },
    rankings: {
      disciplinas: contar(disciplinas),
      kits: contar(kits),
      linguagens: contar(linguagens),
      anos: contar(anos),
      competicoes: contar(competicoes),
    },
  };
}
