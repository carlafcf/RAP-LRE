import Link from "next/link";
import { Suspense } from "react";
import { MenuUsuario } from "@/components/menu";
import { Logo } from "@/components/logo";
import { IA_ATIVA } from "@/lib/recursos";

function EmBreve() {
  return (
    <span className="ml-1 rounded-full bg-zinc-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-zinc-500 dark:bg-zinc-800">
      em breve
    </span>
  );
}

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
          {IA_ATIVA ? (
            <Link href="/aulas/gerar">Gerar com IA</Link>
          ) : (
            <span aria-disabled="true" title="Em breve" className="cursor-not-allowed text-zinc-400 dark:text-zinc-600">
              Gerar com IA <EmBreve />
            </span>
          )}
          <Suspense>
            <MenuUsuario />
          </Suspense>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Suspense fallback={<p className="text-zinc-500">Carregando...</p>}>{children}</Suspense>
      </main>
      <footer className="border-t border-zinc-200 dark:border-zinc-800">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-sm text-zinc-500">
          <span className="flex flex-col gap-0.5">
            <span>RAP-LRE · Repositório de aulas de robótica</span>
            <span>
              Desenvolvido pelo grupo de pesquisa{" "}
              <strong className="font-semibold text-zinc-700 dark:text-zinc-300">NatalNet - UFRN</strong>
            </span>
          </span>
          <Link href="/termos" className="hover:text-zinc-800 hover:underline dark:hover:text-zinc-200">
            Termos de uso e privacidade
          </Link>
        </div>
      </footer>
    </>
  );
}
