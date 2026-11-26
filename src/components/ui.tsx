export const estiloCampo =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm font-normal dark:border-zinc-700 dark:bg-zinc-900";

export const estiloBotaoSecundario =
  "rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-semibold hover:border-zinc-500 dark:border-zinc-700";

export function Campo({
  rotulo,
  obrigatorio,
  dica,
  grupo,
  children,
}: {
  rotulo: string;
  obrigatorio?: boolean;
  dica?: string;
  /** Use quando o conteúdo tem vários controles (rádios, uploads): vira um grupo em vez de <label>. */
  grupo?: boolean;
  children: React.ReactNode;
}) {
  const Tag = grupo ? "div" : "label";
  return (
    <Tag role={grupo ? "group" : undefined} aria-label={grupo ? rotulo : undefined} className="flex flex-col gap-1 text-sm font-medium">
      <span>
        {rotulo}
        {obrigatorio && <span className="text-red-600"> *</span>}
      </span>
      {children}
      {dica && <span className="text-xs font-normal text-zinc-500">{dica}</span>}
    </Tag>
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

const CORES_STATUS = {
  PENDENTE: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  APROVADA: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  RECUSADA: "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200",
} as const;

const ROTULO_STATUS = { PENDENTE: "Pendente", APROVADA: "Aprovada", RECUSADA: "Recusada" } as const;

export function SeloStatus({ status }: { status: keyof typeof CORES_STATUS }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${CORES_STATUS[status]}`}>
      {ROTULO_STATUS[status]}
    </span>
  );
}
