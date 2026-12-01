import Link from "next/link";
import { avisosNaoLidos } from "@/lib/comentarios";
import { exigirUsuario } from "@/lib/sessao";
import { BotaoMarcarTodosLidos, ListaAvisos } from "@/components/avisos";

export const metadata = { title: "Avisos · RAP-LRE" };

export default async function AvisosPage() {
  const u = await exigirUsuario("/avisos");
  const grupos = await avisosNaoLidos(u.id);
  return (
    <section className="flex max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Avisos</h1>
          <p className="text-zinc-600 dark:text-zinc-400">Comentários novos nas suas aulas e respostas aos seus comentários.</p>
        </div>
        {grupos.length > 0 && <BotaoMarcarTodosLidos />}
      </div>
      {grupos.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
          Nenhum aviso novo. <Link href={`/professores/${u.id}`} className="font-semibold text-indigo-600 underline dark:text-indigo-400">Ver minhas aulas</Link>
        </p>
      ) : (
        <ListaAvisos grupos={grupos} />
      )}
    </section>
  );
}
