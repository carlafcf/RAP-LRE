import { Suspense } from "react";

/** Telas de entrada e primeiro acesso: tela cheia, sem o menu do site. */
export default function EntradaLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--fundo-entrada)]" />}>
      <div className="min-h-screen bg-[var(--fundo-entrada)]">{children}</div>
    </Suspense>
  );
}
