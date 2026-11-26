import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MenuUsuario } from "@/components/menu";
import "./globals.css";

export const metadata: Metadata = {
  title: "RAP-LRE · Repositório de aulas de robótica",
  description: "Repositório de aulas de robótica para professores: cadastre, gere com IA e escolha aulas.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <header className="border-b border-zinc-200 dark:border-zinc-800">
          <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 text-sm">
            <Link href="/" className="text-base font-bold">
              RAP-LRE
            </Link>
            <Link href="/aulas">Catálogo</Link>
            <Link href="/aulas/nova">Cadastrar aula</Link>
            <Link href="/aulas/gerar">Gerar com IA</Link>
            <Suspense>
              <MenuUsuario />
            </Suspense>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
          <Suspense fallback={<p className="text-zinc-500">Carregando...</p>}>{children}</Suspense>
        </main>
      </body>
    </html>
  );
}
