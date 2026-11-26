import { NIVEIS, ROTULO_NIVEL } from "@/lib/aulas";

export const estiloCampo =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900";

export function Campo({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {rotulo}
      {children}
    </label>
  );
}

export function SeletorNivel({ nome = "nivel", padrao }: { nome?: string; padrao?: string }) {
  return (
    <select name={nome} defaultValue={padrao} className={estiloCampo} required={!padrao && nome === "nivel"}>
      {padrao === "" && <option value="">Todas as etapas</option>}
      {NIVEIS.map((n) => (
        <option key={n} value={n}>
          {ROTULO_NIVEL[n]}
        </option>
      ))}
    </select>
  );
}

export function BotaoEnviar({ children, pendente }: { children: React.ReactNode; pendente?: boolean }) {
  return (
    <button
      type="submit"
      disabled={pendente}
      className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
    >
      {children}
    </button>
  );
}
