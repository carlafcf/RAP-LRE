// Lógica do robô em regras "Quando... então...", para o professor que sabe a lógica mas não a sintaxe.
// O robô confere as regras o tempo todo, de cima para baixo, e faz a primeira que valer.
// Se nenhuma valer, faz as ações de "senão".

export const CORES = ["vermelho", "verde", "azul", "amarelo", "preto", "branco"] as const;

type Medida = { rotulo: string; unidade: string };

/** Sensores e o que cada um pode "perceber". */
export const SENSORES = {
  toque: { rotulo: "Sensor de toque", estados: { apertado: "estiver apertado", solto: "estiver solto" } },
  botao: { rotulo: "Botão", estados: { apertado: "estiver apertado", solto: "estiver solto" } },
  cor: { rotulo: "Sensor de cor", estados: { ve: "vir a cor" } },
  distancia: {
    rotulo: "Sensor de distância",
    estados: { menor: "medir menos de", maior: "medir mais de" },
    medida: { rotulo: "cm", unidade: "cm" } as Medida,
  },
  luz: {
    rotulo: "Sensor de luz",
    estados: { menor: "medir menos de", maior: "medir mais de" },
    medida: { rotulo: "%", unidade: "%" } as Medida,
  },
  linha: { rotulo: "Sensor de linha", estados: { sobre: "estiver sobre a linha", fora: "estiver fora da linha" } },
  outro: { rotulo: "Outra condição", estados: { texto: "" } },
} as const;

export type TipoSensor = keyof typeof SENSORES;

/** Ações que o robô pode fazer. `parametro` diz o que o campo extra significa. */
export const ACOES = {
  frente: { rotulo: "Andar para frente", parametro: "segundos" },
  tras: { rotulo: "Andar para trás", parametro: "segundos" },
  direita: { rotulo: "Virar à direita", parametro: "graus" },
  esquerda: { rotulo: "Virar à esquerda", parametro: "graus" },
  parar: { rotulo: "Parar", parametro: null },
  led: { rotulo: "Acender o LED", parametro: "cor" },
  apagar: { rotulo: "Apagar o LED", parametro: null },
  som: { rotulo: "Tocar som", parametro: "texto" },
  mostrar: { rotulo: "Mostrar na tela", parametro: "texto" },
  esperar: { rotulo: "Esperar", parametro: "segundos" },
  garra: { rotulo: "Abrir/fechar a garra", parametro: "garra" },
  outro: { rotulo: "Outra ação", parametro: "texto" },
} as const;

export type TipoAcao = keyof typeof ACOES;

export type Condicao = { sensor: TipoSensor; nome: string; estado: string; valor: string };
export type Acao = { tipo: TipoAcao; valor: string };
export type Regra = { quando: Condicao[]; juncao: "e" | "ou"; entao: Acao[] };
export type Logica = { regras: Regra[]; senao: Acao[]; descricao: string };

export const LOGICA_VAZIA: Logica = { regras: [], senao: [], descricao: "" };

export const novaCondicao = (): Condicao => ({ sensor: "toque", nome: "1", estado: "apertado", valor: "" });
export const novaAcao = (): Acao => ({ tipo: "frente", valor: "" });
export const novaRegra = (): Regra => ({ quando: [novaCondicao()], juncao: "e", entao: [novaAcao()] });

/** Exemplo para quem quer ver como funciona. */
export const EXEMPLO_LOGICA: Logica = {
  regras: [
    {
      quando: [
        { sensor: "toque", nome: "1", estado: "apertado", valor: "" },
        { sensor: "toque", nome: "2", estado: "apertado", valor: "" },
      ],
      juncao: "e",
      entao: [{ tipo: "frente", valor: "" }],
    },
    { quando: [{ sensor: "toque", nome: "1", estado: "apertado", valor: "" }], juncao: "e", entao: [{ tipo: "direita", valor: "" }] },
    { quando: [{ sensor: "toque", nome: "2", estado: "apertado", valor: "" }], juncao: "e", entao: [{ tipo: "esquerda", valor: "" }] },
  ],
  senao: [{ tipo: "parar", valor: "" }],
  descricao: "",
};

export const estadosDe = (sensor: TipoSensor) => SENSORES[sensor].estados as Record<string, string>;
export const medidaDe = (sensor: TipoSensor): Medida | undefined => ("medida" in SENSORES[sensor] ? (SENSORES[sensor] as { medida: Medida }).medida : undefined);

const ehSensor = (v: unknown): v is TipoSensor => typeof v === "string" && v in SENSORES;
const ehAcao = (v: unknown): v is TipoAcao => typeof v === "string" && v in ACOES;
const texto = (v: unknown, max = 200) => (typeof v === "string" ? v.slice(0, max) : "");
const lista = (v: unknown, max: number) => (Array.isArray(v) ? v.slice(0, max) : []);

function normalizarCondicao(bruto: unknown): Condicao | null {
  const o = (bruto ?? {}) as Record<string, unknown>;
  if (!ehSensor(o.sensor)) return null;
  const estados = estadosDe(o.sensor);
  const estado = typeof o.estado === "string" && o.estado in estados ? o.estado : Object.keys(estados)[0];
  return { sensor: o.sensor, nome: texto(o.nome, 30), estado, valor: texto(o.valor) };
}

function normalizarAcao(bruto: unknown): Acao | null {
  const o = (bruto ?? {}) as Record<string, unknown>;
  return ehAcao(o.tipo) ? { tipo: o.tipo, valor: texto(o.valor) } : null;
}

const acoes = (v: unknown) => lista(v, 20).map(normalizarAcao).filter((a): a is Acao => a !== null);

/** Converte dados de fora (formulário, JSON salvo) para o formato da lógica, descartando o resto. */
export function normalizarLogica(bruto: unknown): Logica {
  const o = (bruto && typeof bruto === "object" ? bruto : {}) as Record<string, unknown>;
  const regras = lista(o.regras, 30).map((r) => {
    const x = (r ?? {}) as Record<string, unknown>;
    return {
      quando: lista(x.quando, 10).map(normalizarCondicao).filter((c): c is Condicao => c !== null),
      juncao: x.juncao === "ou" ? ("ou" as const) : ("e" as const),
      entao: acoes(x.entao),
    };
  });
  return { regras, senao: acoes(o.senao), descricao: texto(o.descricao, 5000) };
}

/** Versão para guardar: sem regras vazias. Devolve null quando não há nada. */
export function logicaParaSalvar(l: Logica): Logica | null {
  const regras = l.regras.filter((r) => r.quando.length > 0 || r.entao.length > 0);
  const limpa = { regras, senao: l.senao, descricao: l.descricao.trim() };
  return regras.length || limpa.senao.length || limpa.descricao ? limpa : null;
}

export const temLogica = (l: Logica | null | undefined) => Boolean(l && logicaParaSalvar(l));

// ---------------------------------------------------------------------------
// Em palavras
// ---------------------------------------------------------------------------

export function descreverCondicao(c: Condicao) {
  if (c.sensor === "outro") return c.valor.trim() || "(condição a descrever)";
  const sensor = `o ${SENSORES[c.sensor].rotulo.toLowerCase()}${c.nome.trim() ? ` ${c.nome.trim()}` : ""}`;
  const estado = estadosDe(c.sensor)[c.estado] ?? "";
  const medida = medidaDe(c.sensor);
  if (c.sensor === "cor") return `${sensor} ${estado} ${c.valor || "?"}`;
  if (medida) return `${sensor} ${estado} ${c.valor || "?"} ${medida.unidade}`;
  return `${sensor} ${estado}`;
}

export function descreverAcao(a: Acao) {
  const v = a.valor.trim();
  switch (a.tipo) {
    case "frente":
    case "tras":
      return `${ACOES[a.tipo].rotulo.toLowerCase()}${v ? ` por ${v} s` : ""}`;
    case "direita":
    case "esquerda":
      return `${ACOES[a.tipo].rotulo.toLowerCase()}${v ? ` ${v}°` : ""}`;
    case "led":
      return `acender o LED${v ? ` ${v}` : ""}`;
    case "som":
      return `tocar som${v ? `: ${v}` : ""}`;
    case "mostrar":
      return `mostrar na tela${v ? ` "${v}"` : ""}`;
    case "esperar":
      return `esperar${v ? ` ${v} s` : ""}`;
    case "garra":
      return v === "abrir" ? "abrir a garra" : v === "fechar" ? "fechar a garra" : "abrir/fechar a garra";
    case "outro":
      return v || "(ação a descrever)";
    default:
      return ACOES[a.tipo].rotulo.toLowerCase();
  }
}

const juntar = (itens: string[], conector: string) =>
  itens.length <= 1 ? (itens[0] ?? "") : `${itens.slice(0, -1).join(", ")} ${conector} ${itens[itens.length - 1]}`;

export const descreverQuando = (r: Regra) => juntar(r.quando.map(descreverCondicao), r.juncao) || "(sem condição)";
export const descreverEntao = (acoes: Acao[]) => juntar(acoes.map(descreverAcao), "e") || "(nenhuma ação)";

/** A lógica inteira em frases, uma por regra. */
export function logicaEmPalavras(l: Logica): string[] {
  const linhas = l.regras.map((r, i) => `${i + 1}. Quando ${descreverQuando(r)}: ${descreverEntao(r.entao)}.`);
  if (l.senao.length) linhas.push(`${l.regras.length ? "Senão" : "Sempre"}: ${descreverEntao(l.senao)}.`);
  return linhas;
}

// ---------------------------------------------------------------------------
// Regras que nunca acontecem
// ---------------------------------------------------------------------------

const chave = (c: Condicao) => JSON.stringify([c.sensor, c.nome.trim().toLowerCase(), c.estado, c.valor.trim().toLowerCase()]);

/**
 * Para cada regra que nunca vai ser usada, o número da regra anterior que "rouba" a vez dela.
 * Ex.: "toque 1 apertado" antes de "toque 1 apertado e toque 2 apertado": a segunda nunca acontece,
 * porque sempre que ela vale, a primeira também vale e vem antes.
 */
export function regrasInalcancaveis(l: Logica): Map<number, number> {
  const resultado = new Map<number, number>();
  l.regras.forEach((r, j) => {
    if (!r.quando.length) return;
    const condJ = r.quando.map(chave);
    for (let i = 0; i < j; i++) {
      const anterior = l.regras[i];
      if (!anterior.quando.length) continue;
      const condI = anterior.quando.map(chave);
      const iE = anterior.juncao === "e" || condI.length === 1;
      const jE = r.juncao === "e" || condJ.length === 1;
      // Anterior com "e": cobre a regra j quando todas as condições dela também estão em j.
      // Anterior com "ou": cobre j se j exige ("e") alguma das condições dela, ou se todas as alternativas de j estão nela.
      const cobre = iE
        ? jE
          ? condI.every((c) => condJ.includes(c))
          : condJ.every((c) => condI.length === 1 && condI[0] === c)
        : jE
          ? condJ.some((c) => condI.includes(c))
          : condJ.every((c) => condI.includes(c));
      if (cobre) {
        resultado.set(j, i);
        return;
      }
    }
  });
  return resultado;
}
