import { descreverEntao, descreverQuando, regrasInalcancaveis, type Logica } from "@/lib/logica";
import { CopiarCodigo } from "./copiar-codigo";

/** Lógica do robô (regras) e código escrito, na página da aula. */
export function LogicaECodigo({ logica, codigo, codigoIa, linguagem }: { logica: Logica | null; codigo: string | null; codigoIa: boolean; linguagem: string | null }) {
  if (!logica && !codigo) return null;
  const inalcancaveis = logica ? regrasInalcancaveis(logica) : new Map();
  return (
    <section id="programacao" className="flex scroll-mt-6 flex-col gap-4">
      <h2 className="text-lg font-semibold">Programação</h2>
      {logica && (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            <strong>Lógica do robô.</strong> O robô confere as regras o tempo todo, de cima para baixo, e faz a primeira que valer.
          </p>
          {logica.regras.length > 0 && (
            <ol className="flex flex-col gap-2">
              {logica.regras.map((r, i) => (
                <li key={i} className="grid gap-x-3 gap-y-1 rounded-xl border border-zinc-200 p-3 text-sm sm:grid-cols-[auto_1fr_auto_1fr] sm:items-baseline dark:border-zinc-800">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200">
                    {i + 1}
                  </span>
                  <span>
                    <span className="font-bold text-indigo-700 dark:text-indigo-300">Quando </span>
                    {descreverQuando(r)}
                  </span>
                  <span className="hidden text-zinc-400 sm:block" aria-hidden="true">
                    →
                  </span>
                  <span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-300">Então </span>
                    {descreverEntao(r.entao)}
                    {inalcancaveis.has(i) && <span className="ml-1 text-xs text-amber-700 dark:text-amber-300">(nunca acontece: a regra {inalcancaveis.get(i) + 1} vem antes)</span>}
                  </span>
                </li>
              ))}
            </ol>
          )}
          {logica.senao.length > 0 && (
            <p className="rounded-xl border border-dashed border-zinc-300 p-3 text-sm dark:border-zinc-700">
              <span className="font-bold">{logica.regras.length ? "Se nenhuma regra valer: " : "Sempre: "}</span>
              {descreverEntao(logica.senao)}
            </p>
          )}
          {logica.descricao && <p className="whitespace-pre-line text-sm text-zinc-700 dark:text-zinc-300">{logica.descricao}</p>}
        </div>
      )}
      {codigo && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold">Código{linguagem ? ` · ${linguagem}` : ""}</p>
            <CopiarCodigo codigo={codigo} />
          </div>
          {codigoIa && (
            <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">
              ✨ Gerado com IA a partir da lógica e ainda não marcado como testado. Confira portas e motores e teste no robô antes da aula.
            </p>
          )}
          <pre className="max-h-[32rem] overflow-auto rounded-xl bg-zinc-950 p-4 text-[13px] leading-relaxed text-zinc-100">
            <code>{codigo}</code>
          </pre>
        </div>
      )}
    </section>
  );
}
