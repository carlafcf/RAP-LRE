import { redirect } from "next/navigation";
import { CartaoEntrada } from "@/components/cartao-entrada";
import { RESUMO_TERMOS } from "@/lib/termos";
import { caminhoInterno, usuarioAtual } from "@/lib/sessao";
import { FormularioTermos } from "./formulario";

export const metadata = { title: "Termos de uso · RAP-LRE" };

export default async function AceitarTermosPage({ searchParams }: { searchParams: Promise<{ voltar?: string }> }) {
  const voltar = caminhoInterno((await searchParams).voltar);
  const u = await usuarioAtual();
  if (!u) redirect(`/entrar?voltar=${encodeURIComponent(voltar)}`);
  if (u.termosAceitos) redirect(voltar);

  return (
    <CartaoEntrada largo>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-extrabold tracking-tight">Antes de começar, {u.name.split(" ")[0]}</h1>
          <p className="text-zinc-600 dark:text-zinc-400">Estes são os pontos principais dos nossos termos de uso:</p>
        </div>
        <ul className="flex flex-col gap-3">
          {RESUMO_TERMOS.map((t, i) => (
            <li key={t} className="flex gap-3 text-sm leading-relaxed">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                {i + 1}
              </span>
              {t}
            </li>
          ))}
        </ul>
        <FormularioTermos voltar={voltar} />
      </div>
    </CartaoEntrada>
  );
}
