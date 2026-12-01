import Link from "next/link";
import { Suspense } from "react";
import { MenuUsuario } from "@/components/menu";
import { Logo } from "@/components/logo";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-zinc-200 dark:border-zinc-800">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 text-sm">
          <Link href="/" aria-label="Início">
            <Logo />
          </Link>
          <Link href="/aulas">Catálogo</Link>
          <Link href="/aulas/nova">Cadastrar aula</Link>
          <Link href="/aulas/gerar">Gerar com IA</Link>
          <Suspense>
            <MenuUsuario />
          </Suspense>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Suspense fallback={<p className="text-zinc-500">Carregando...</p>}>{children}</Suspense>
      </main>
    </>
  );
}
