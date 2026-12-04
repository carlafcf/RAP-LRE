/** Anos escolares (códigos guardados no banco → rótulos). A ordem importa: é usada para formar intervalos. */
export const ANOS_ESCOLARES = [
  { codigo: "EI", rotulo: "Educação Infantil", curto: "Ed. Infantil", etapa: "Educação Infantil" },
  { codigo: "EF1", rotulo: "1º ano do Fundamental", curto: "1º", etapa: "Fundamental I" },
  { codigo: "EF2", rotulo: "2º ano do Fundamental", curto: "2º", etapa: "Fundamental I" },
  { codigo: "EF3", rotulo: "3º ano do Fundamental", curto: "3º", etapa: "Fundamental I" },
  { codigo: "EF4", rotulo: "4º ano do Fundamental", curto: "4º", etapa: "Fundamental I" },
  { codigo: "EF5", rotulo: "5º ano do Fundamental", curto: "5º", etapa: "Fundamental I" },
  { codigo: "EF6", rotulo: "6º ano do Fundamental", curto: "6º", etapa: "Fundamental II" },
  { codigo: "EF7", rotulo: "7º ano do Fundamental", curto: "7º", etapa: "Fundamental II" },
  { codigo: "EF8", rotulo: "8º ano do Fundamental", curto: "8º", etapa: "Fundamental II" },
  { codigo: "EF9", rotulo: "9º ano do Fundamental", curto: "9º", etapa: "Fundamental II" },
  { codigo: "EM1", rotulo: "1ª série do Ensino Médio", curto: "1ª", etapa: "Ensino Médio" },
  { codigo: "EM2", rotulo: "2ª série do Ensino Médio", curto: "2ª", etapa: "Ensino Médio" },
  { codigo: "EM3", rotulo: "3ª série do Ensino Médio", curto: "3ª", etapa: "Ensino Médio" },
  { codigo: "TEC", rotulo: "Ensino Técnico", curto: "Técnico", etapa: "Técnico e EJA" },
  { codigo: "EJA", rotulo: "Educação de Jovens e Adultos (EJA)", curto: "EJA", etapa: "Técnico e EJA" },
] as const;

export type CodigoAno = (typeof ANOS_ESCOLARES)[number]["codigo"];
const CODIGOS = ANOS_ESCOLARES.map((a) => a.codigo) as readonly string[];
export const ehAno = (c: string): c is CodigoAno => CODIGOS.includes(c);
export const rotuloAno = (c: string) => ANOS_ESCOLARES.find((a) => a.codigo === c)?.rotulo ?? c;

/** Etapas, na ordem, com seus anos (para montar os botões do formulário). */
export const ETAPAS = [...new Set(ANOS_ESCOLARES.map((a) => a.etapa))].map((etapa) => ({
  etapa,
  anos: ANOS_ESCOLARES.filter((a) => a.etapa === etapa),
}));

/**
 * Resume uma lista de anos em texto curto, juntando anos seguidos da mesma etapa:
 * ["EF6","EF7","EF8","EM1"] → "6º ao 8º ano EF · 1ª série EM"; ["EM1","EM2"] → "1ª à 2ª série EM".
 */
export function resumoAnos(codigos: string[]): string {
  const idx = codigos.filter(ehAno).map((c) => CODIGOS.indexOf(c)).sort((a, b) => a - b);
  const grupos: number[][] = [];
  for (const i of idx) {
    const g = grupos.at(-1);
    if (g && i === g.at(-1)! + 1 && ANOS_ESCOLARES[i].etapa === ANOS_ESCOLARES[g[0]].etapa) g.push(i);
    else grupos.push([i]);
  }
  return grupos
    .map((g) => {
      const ini = ANOS_ESCOLARES[g[0]];
      const fim = ANOS_ESCOLARES[g.at(-1)!];
      if (ini.codigo === "EI" || ini.codigo === "TEC" || ini.codigo === "EJA") {
        return g.map((i) => ANOS_ESCOLARES[i].curto).join(" e ");
      }
      const em = ini.codigo.startsWith("EM");
      const sufixo = em ? "série EM" : "ano EF";
      return g.length === 1 ? `${ini.curto} ${sufixo}` : `${ini.curto} ${em ? "à" : "ao"} ${fim.curto} ${sufixo}`;
    })
    .join(" · ");
}
