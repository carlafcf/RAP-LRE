/** Nível de dificuldade da montagem do robô e da programação (são avaliados separadamente). */
export const NIVEIS = [
  { codigo: "FACIL", rotulo: "Fácil" },
  { codigo: "MEDIO", rotulo: "Médio" },
  { codigo: "DIFICIL", rotulo: "Difícil" },
] as const;

export type Nivel = (typeof NIVEIS)[number]["codigo"];

export const ehNivel = (v: unknown): v is Nivel => NIVEIS.some((n) => n.codigo === v);

export const rotuloNivel = (v: string | null | undefined) => NIVEIS.find((n) => n.codigo === v)?.rotulo ?? "";
