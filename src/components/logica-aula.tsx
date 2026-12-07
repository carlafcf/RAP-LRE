import type { Logica } from "@/lib/logica";
import { CopiarCodigo } from "./copiar-codigo";

/** Lógica do robô (em palavras) e código escrito, na página da aula. */
export function LogicaECodigo({ logica, codigo, codigoIa, linguagem }: { logica: Logica | null; codigo: string | null; codigoIa: boolean; linguagem: string | null }) {
  if (!logica && !codigo) return null;
  return (
    <section id="programacao" className="flex scroll-mt-6 flex-col gap-4">
      <h2 className="text-lg font-semibold">Programação</h2>
      {logica && (
        <div className="flex flex-col gap-1">
          <p className="text-sm font-semibold">Lógica do robô</p>
          <p className="whitespace-pre-line text-sm text-zinc-700 dark:text-zinc-300">{logica.descricao}</p>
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
