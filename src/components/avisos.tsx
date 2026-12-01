import Link from "next/link";
import { quemComentou, type GrupoNotificacao } from "@/lib/comentarios";
import { marcarAvisosLidos } from "@/app/(site)/aulas/comentarios";

/** Lista de avisos agrupados por aula: "Rafael e mais 2 pessoas comentaram em Robô seguidor de linha". */
export function ListaAvisos({ grupos, limite }: { grupos: GrupoNotificacao[]; limite?: number }) {
  const visiveis = limite ? grupos.slice(0, limite) : grupos;
  return (
    <ul className="flex flex-col gap-2">
      {visiveis.map((g) => {
        const verbo =
          g.respostas === g.quantidade
            ? g.pessoas.length > 1
              ? "responderam a você"
              : "respondeu a você"
            : g.pessoas.length > 1
              ? "comentaram"
              : "comentou";
        return (
          <li key={g.aulaId}>
            <Link
              href={`/aulas/${g.aulaId}#comentario-${g.comentarioId}`}
              className="flex items-center gap-3 rounded-xl bg-white/80 px-4 py-3 text-sm shadow-sm ring-1 ring-zinc-200 transition hover:ring-indigo-400 dark:bg-zinc-900/80 dark:ring-zinc-800"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-base dark:bg-indigo-950" aria-hidden="true">
                💬
              </span>
              <span className="flex-1">
                <strong>{quemComentou(g.pessoas)}</strong> {verbo} em <strong>{g.titulo}</strong>
                {g.quantidade > 1 && <span className="text-zinc-500"> · {g.quantidade} novos</span>}
                <span className="block text-xs text-zinc-500">{g.quando}</span>
              </span>
              <span className="text-indigo-600 dark:text-indigo-400" aria-hidden="true">
                →
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function BotaoMarcarTodosLidos() {
  return (
    <form
      action={async () => {
        "use server";
        await marcarAvisosLidos();
      }}
    >
      <button className="text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400">Marcar todos como lidos</button>
    </form>
  );
}
