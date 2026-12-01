import Link from "next/link";
import { redirect } from "next/navigation";
import { googleHabilitado } from "@/lib/auth";
import { db } from "@/lib/db";
import { caminhoInterno, usuarioAtual } from "@/lib/sessao";
import { PainelFotos } from "@/components/painel-fotos";
import { FormularioEntrar } from "./formulario";

export const metadata = { title: "Entrar · RAP-LRE" };

export default async function EntrarPage({ searchParams }: { searchParams: Promise<{ voltar?: string }> }) {
  const destino = caminhoInterno((await searchParams).voltar);
  if (await usuarioAtual()) redirect(`/boas-vindas?voltar=${encodeURIComponent(destino)}`);

  const fotos = await db.imagemEntrada.findMany({
    orderBy: [{ ordem: "asc" }, { criadoEm: "asc" }],
    select: { id: true, url: true, legenda: true },
  });

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr] lg:gap-6 lg:p-4">
      <PainelFotos fotos={fotos} />

      <div className="flex flex-col px-6 py-10 sm:px-10">
        <Link href="/" className="self-end text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200">
          Ver o catálogo sem entrar →
        </Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-8">
          <FormularioEntrar google={googleHabilitado} voltar={destino} />
        </div>
      </div>
    </div>
  );
}
