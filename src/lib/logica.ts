// Lógica do robô: o professor explica com as próprias palavras o que o robô faz
// (ex.: "se o sensor 1 for apertado, vira à direita"), e a IA pode escrever o código a partir disso.

export type Logica = { descricao: string };

export const LOGICA_VAZIA: Logica = { descricao: "" };

/**
 * Converte dados de fora (formulário, JSON salvo) para o formato da lógica.
 * Aulas salvas com a versão antiga (regras "Quando... então...") têm as regras convertidas em texto.
 */
export function normalizarLogica(bruto: unknown): Logica {
  const o = (bruto && typeof bruto === "object" ? bruto : {}) as Record<string, unknown>;
  const descricao = texto(o.descricao, 5000);
  const antigas = regrasEmPalavras(normalizarRegrasAntigas(o));
  return { descricao: [antigas.join("\n"), descricao].filter((t) => t.trim()).join("\n\n").slice(0, 8000) };
}

/** Versão para guardar. Devolve null quando não há nada. */
export function logicaParaSalvar(l: Logica): Logica | null {
  const descricao = l.descricao.trim();
  return descricao ? { descricao } : null;
}

export const temLogica = (l: Logica | null | undefined) => Boolean(l && logicaParaSalvar(l));

// ---------------------------------------------------------------------------
// Formato antigo (regras "Quando... então..."), só para ler aulas salvas antes
// ---------------------------------------------------------------------------

type Medida = { rotulo: string; unidade: string };

/** Sensores e o que cada um pode "perceber". */
const SENSORES = {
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

type TipoSensor = keyof typeof SENSORES;

/** Ações que o robô pode fazer. `parametro` diz o que o campo extra significa. */
const ACOES = {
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

type TipoAcao = keyof typeof ACOES;

type Condicao = { sensor: TipoSensor; nome: string; estado: string; valor: string };
type Acao = { tipo: TipoAcao; valor: string };
type Regra = { quando: Condicao[]; juncao: "e" | "ou"; entao: Acao[] };
const estadosDe = (sensor: TipoSensor) => SENSORES[sensor].estados as Record<string, string>;
const medidaDe = (sensor: TipoSensor): Medida | undefined => ("medida" in SENSORES[sensor] ? (SENSORES[sensor] as { medida: Medida }).medida : undefined);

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


function normalizarRegrasAntigas(o: Record<string, unknown>): { regras: Regra[]; senao: Acao[] } {
  const regras = lista(o.regras, 30)
    .map((r) => {
      const x = (r ?? {}) as Record<string, unknown>;
      return {
        quando: lista(x.quando, 10).map(normalizarCondicao).filter((c): c is Condicao => c !== null),
        juncao: x.juncao === "ou" ? ("ou" as const) : ("e" as const),
        entao: acoes(x.entao),
      };
    })
    .filter((r) => r.quando.length > 0 || r.entao.length > 0);
  return { regras, senao: acoes(o.senao) };
}

// ---------------------------------------------------------------------------
// Em palavras
// ---------------------------------------------------------------------------

function descreverCondicao(c: Condicao) {
  if (c.sensor === "outro") return c.valor.trim() || "(condição a descrever)";
  const sensor = `o ${SENSORES[c.sensor].rotulo.toLowerCase()}${c.nome.trim() ? ` ${c.nome.trim()}` : ""}`;
  const estado = estadosDe(c.sensor)[c.estado] ?? "";
  const medida = medidaDe(c.sensor);
  if (c.sensor === "cor") return `${sensor} ${estado} ${c.valor || "?"}`;
  if (medida) return `${sensor} ${estado} ${c.valor || "?"} ${medida.unidade}`;
  return `${sensor} ${estado}`;
}

function descreverAcao(a: Acao) {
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

const descreverQuando = (r: Regra) => juntar(r.quando.map(descreverCondicao), r.juncao) || "(sem condição)";
const descreverEntao = (acoes: Acao[]) => juntar(acoes.map(descreverAcao), "e") || "(nenhuma ação)";

/** A lógica inteira em frases, uma por regra. */
function regrasEmPalavras(l: { regras: Regra[]; senao: Acao[] }): string[] {
  const linhas = l.regras.map((r, i) => `${i + 1}. Quando ${descreverQuando(r)}: ${descreverEntao(r.entao)}.`);
  if (l.senao.length) linhas.push(`${l.regras.length ? "Senão" : "Sempre"}: ${descreverEntao(l.senao)}.`);
  return linhas;
}
