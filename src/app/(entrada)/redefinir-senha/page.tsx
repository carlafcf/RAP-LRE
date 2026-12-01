import Link from "next/link";
import { CartaoEntrada } from "@/components/cartao-entrada";
import { FormularioNovaSenha } from "./formulario";

export const metadata = { title: "Nova senha · RAP-LRE" };

export default async function RedefinirSenhaPage({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const { token, error } = await searchParams;
  return (
    <CartaoEntrada>
      {token && !error ? (
        <FormularioNovaSenha token={token} />
      ) : (
        <div className="flex flex-col gap-4">
          <h1 className="text-2xl font-extrabold tracking-tight">Link inválido ou expirado</h1>
          <p className="text-zinc-600 dark:text-zinc-400">Os links para trocar a senha valem por 1 hora e só podem ser usados uma vez.</p>
          <Link href="/esqueci-senha" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
            Pedir um novo link →
          </Link>
        </div>
      )}
    </CartaoEntrada>
  );
}
