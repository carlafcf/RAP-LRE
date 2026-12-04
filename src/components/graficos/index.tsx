import { ESTADOS } from "@/lib/estados";
import { GRADE_ESTADOS } from "@/lib/impacto";

const formatar = (n: number) => n.toLocaleString("pt-BR");
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const rotuloMes = (mes: string) => {
  const [ano, m] = mes.split("-");
  return { curto: MESES[Number(m) - 1], longo: `${MESES[Number(m) - 1]}/${ano}` };
};

/** Número de destaque. */
export function NumeroDestaque({ valor, rotulo, detalhe }: { valor: number; rotulo: string; detalhe?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
      <span className="text-3xl font-extrabold tabular-nums">{formatar(valor)}</span>
      <span className="text-sm font-semibold">{rotulo}</span>
      {detalhe && <span className="text-xs text-zinc-500">{detalhe}</span>}
    </div>
  );
}

/** Faixa (0–4) de um valor na escala do mapa. */
function faixa(valor: number, maximo: number) {
  if (!valor) return 0;
  return Math.min(4, Math.max(1, Math.ceil((valor / maximo) * 4)));
}

/**
 * Mapa do Brasil em grade: cada estado é um quadrado na posição aproximada do mapa.
 * Cor = quantidade (uma cor só, mais escura = mais); o número aparece escrito no quadrado.
 */
export function MapaEstados({ valores, rotulo }: { valores: Record<string, number>; rotulo: string }) {
  const maximo = Math.max(1, ...Object.values(valores));
  const limites = [1, 2, 3, 4].map((f) => Math.ceil((maximo * f) / 4));
  return (
    <div className="flex flex-col gap-3">
      <div className="mx-auto grid w-full max-w-md grid-cols-6 gap-[2px]" role="img" aria-label={`${rotulo} por estado (a tabela abaixo tem os números)`}>
        {ESTADOS.map((e) => {
          const [col, lin] = GRADE_ESTADOS[e.uf];
          const v = valores[e.uf] ?? 0;
          const f = faixa(v, maximo);
          return (
            <div
              key={e.uf}
              tabIndex={0}
              aria-label={`${e.nome}: ${formatar(v)}`}
              style={{
                gridColumnStart: col + 1,
                gridRowStart: lin + 1,
                background: `var(--mapa-${f})`,
                color: f >= 3 ? "var(--mapa-texto-escuro)" : f === 0 ? undefined : "var(--mapa-texto-claro)",
              }}
              className="group relative flex aspect-square flex-col items-center justify-center rounded-[4px] text-[11px] font-bold leading-tight outline-none ring-indigo-500 focus-visible:ring-2 sm:text-xs"
            >
              <span>{e.uf}</span>
              <span className="tabular-nums opacity-90">{v ? formatar(v) : ""}</span>
              <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-zinc-900 px-2.5 py-1.5 text-xs font-normal text-white shadow-lg group-hover:block group-focus:block dark:bg-zinc-100 dark:text-zinc-900">
                {e.nome}: <strong>{formatar(v)}</strong>
              </span>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-zinc-600 dark:text-zinc-400" aria-hidden="true">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-5 rounded-sm" style={{ background: "var(--mapa-0)" }} /> 0
        </span>
        {limites.map((lim, i) => {
          const de = i === 0 ? 1 : limites[i - 1] + 1;
          if (de > lim) return null;
          return (
            <span key={i} className="flex items-center gap-1.5">
              <span className="h-3 w-5 rounded-sm" style={{ background: `var(--mapa-${i + 1})` }} />
              {de === lim ? formatar(lim) : `${formatar(de)}–${formatar(lim)}`}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** Barras verticais por mês (uma série). O maior valor e o último mês ficam com o número escrito. */
export function BarrasMensais({ dados, rotulo }: { dados: { mes: string; total: number }[]; rotulo: string }) {
  const maximo = Math.max(1, ...dados.map((d) => d.total));
  const iMax = dados.findIndex((d) => d.total === maximo);
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-sm font-bold">{rotulo}</figcaption>
      <div className="flex h-36 items-end gap-[2px] border-b border-zinc-300 dark:border-zinc-700" role="img" aria-label={`${rotulo} nos últimos 12 meses`}>
        {dados.map((d, i) => {
          const mostrarValor = d.total > 0 && (i === iMax || i === dados.length - 1);
          return (
            <div key={d.mes} tabIndex={0} className="group relative flex h-full flex-1 flex-col justify-end outline-none" aria-label={`${rotuloMes(d.mes).longo}: ${d.total}`}>
              {mostrarValor && <span className="mb-0.5 text-center text-[10px] font-semibold tabular-nums text-zinc-600 dark:text-zinc-300">{d.total}</span>}
              <div
                className="w-full rounded-t-[4px] transition group-hover:opacity-80"
                style={{ height: `${(d.total / maximo) * 100}%`, minHeight: d.total ? 3 : 0, background: "var(--grafico-serie)" }}
              />
              <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-zinc-900 px-2 py-1 text-xs text-white shadow-lg group-hover:block group-focus:block dark:bg-zinc-100 dark:text-zinc-900">
                {rotuloMes(d.mes).longo}: <strong>{d.total}</strong>
              </span>
            </div>
          );
        })}
      </div>
      <div className="flex gap-[2px] text-[10px] text-zinc-500" aria-hidden="true">
        {dados.map((d, i) => (
          <span key={d.mes} className="flex-1 text-center">
            {i % 2 === dados.length % 2 ? rotuloMes(d.mes).curto : ""}
          </span>
        ))}
      </div>
    </figure>
  );
}

/** Ranking em barras horizontais (uma série), com nome e valor escritos. */
export function Ranking({ titulo, itens }: { titulo: string; itens: { rotulo: string; total: number }[] }) {
  const maximo = Math.max(1, ...itens.map((i) => i.total));
  return (
    <figure className="flex flex-col gap-2.5">
      <figcaption className="text-sm font-bold">{titulo}</figcaption>
      {itens.length === 0 ? (
        <p className="text-sm text-zinc-500">Sem dados ainda.</p>
      ) : (
        <ol className="flex flex-col gap-1.5">
          {itens.map((i) => (
            <li key={i.rotulo} className="grid grid-cols-[minmax(0,9rem)_1fr_2.5rem] items-center gap-2 text-sm">
              <span className="truncate" title={i.rotulo}>
                {i.rotulo}
              </span>
              <span className="h-3 rounded-r-[4px]" style={{ width: `${(i.total / maximo) * 100}%`, background: "var(--grafico-serie)" }} />
              <span className="text-right tabular-nums text-zinc-600 dark:text-zinc-400">{formatar(i.total)}</span>
            </li>
          ))}
        </ol>
      )}
    </figure>
  );
}
