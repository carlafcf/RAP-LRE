import Link from "next/link";
import { Logo } from "./logo";

/** Moldura das telas curtas de entrada (esqueci a senha, nova senha, termos). */
export function CartaoEntrada({ children, largo = false }: { children: React.ReactNode; largo?: boolean }) {
  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[48rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-indigo-400/30 via-fuchsia-400/25 to-amber-300/25 blur-3xl" aria-hidden="true" />
      <div className={`relative mx-auto flex min-h-screen flex-col gap-8 px-4 py-8 sm:py-12 ${largo ? "max-w-3xl" : "max-w-md"}`}>
        <Link href="/" aria-label="Início">
          <Logo />
        </Link>
        <div className="rounded-[2rem] border border-[var(--borda-entrada)] bg-[var(--cartao-entrada)]/90 p-6 shadow-xl shadow-indigo-900/5 backdrop-blur sm:p-10">
          {children}
        </div>
      </div>
    </div>
  );
}

export const estiloInputEntrada =
  "w-full rounded-xl border border-[var(--borda-entrada)] bg-transparent px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15";
export const estiloBotaoEntrada =
  "rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:-translate-y-0.5 hover:bg-indigo-700 disabled:opacity-60";
