import Link from "next/link";
import { quemComentou, type GrupoNotificacao } from "@/lib/comentarios";
import { marcarAvisosLidos } from "@/app/(site)/aulas/comentarios";

/** Lista de avisos agrupados por aula: "Rafael e mais 2 pessoas comentaram em Robô seguidor de linha". */
const ICONE = {
  comentarios: "💬",
  bloqueio: "⛔",
  desbloqueio: "✅",
  mensagens: "✉️",
  salva_bloqueada: "🔖",
  salva_desbloqueada: "🔖",
  excluida: "🗑️",
  denuncia: "⚑",
  denuncia_analisada: "🛡️",
  adaptada: "🔁",
  relato: "📝",
  nova_aula_seguido: "✨",
  novo_seguidor: "👋",
} as const;
const FUNDO = {
  comentarios: "bg-indigo-100 dark:bg-indigo-950",
  bloqueio: "bg-red-100 dark:bg-red-950",
  desbloqueio: "bg-emerald-100 dark:bg-emerald-950",
  mensagens: "bg-amber-100 dark:bg-amber-950",
  salva_bloqueada: "bg-red-100 dark:bg-red-950",
  salva_desbloqueada: "bg-emerald-100 dark:bg-emerald-950",
  excluida: "bg-zinc-200 dark:bg-zinc-800",
  denuncia: "bg-orange-100 dark:bg-orange-950",
  denuncia_analisada: "bg-sky-100 dark:bg-sky-950",
  adaptada: "bg-violet-100 dark:bg-violet-950",
  relato: "bg-emerald-100 dark:bg-emerald-950",
  nova_aula_seguido: "bg-indigo-100 dark:bg-indigo-950",
  novo_seguidor: "bg-sky-100 dark:bg-sky-950",
} as const;

function Texto({ g }: { g: GrupoNotificacao }) {
  const varios = g.pessoas.length > 1;
  switch (g.categoria) {
    case "bloqueio":
      return (
        <>
          Sua aula <strong>{g.titulo}</strong> foi bloqueada pela administração. Converse com a gente para resolver.
        </>
      );
    case "desbloqueio":
      return (
        <>
          Sua aula <strong>{g.titulo}</strong> foi desbloqueada e voltou a aparecer para todos.
        </>
      );
    case "salva_bloqueada":
      return (
        <>
          A aula <strong>{g.titulo}</strong>, que você salvou, foi bloqueada pela administração e está indisponível por enquanto.
        </>
      );
    case "salva_desbloqueada":
      return (
        <>
          A aula <strong>{g.titulo}</strong>, que você salvou, está disponível de novo.
        </>
      );
    case "excluida":
      return (
        <>
          A aula <strong>{g.titulo}</strong> foi excluída e saiu das suas pastas.
        </>
      );
    case "denuncia":
      return (
        <>
          {g.quantidade > 1 ? `${g.quantidade} novas denúncias` : "Nova denúncia"} sobre a aula <strong>{g.titulo}</strong>
        </>
      );
    case "denuncia_analisada":
      return (
        <>
          A administração analisou sua denúncia sobre <strong>{g.titulo}</strong>. Obrigado por ajudar a cuidar do repositório!
        </>
      );
    case "relato":
      return (
        <>
          <strong>{quemComentou(g.pessoas)}</strong> {varios ? "contaram" : "contou"} como foi aplicar sua aula <strong>{g.titulo}</strong>
        </>
      );
    case "nova_aula_seguido":
      return (
        <>
          <strong>{quemComentou(g.pessoas)}</strong>, que você segue, publicou <strong>{g.titulo}</strong>
        </>
      );
    case "novo_seguidor":
      return (
        <>
          <strong>{quemComentou(g.pessoas)}</strong> {varios ? "começaram" : "começou"} a seguir você
        </>
      );
    case "adaptada":
      return (
        <>
          <strong>{quemComentou(g.pessoas)}</strong> {varios ? "adaptaram" : "adaptou"} sua aula <strong>{g.titulo}</strong>
        </>
      );
    case "mensagens":
      return (
        <>
          <strong>{quemComentou(g.pessoas)}</strong> {varios ? "enviaram" : "enviou"}{" "}
          {g.quantidade > 1 ? `${g.quantidade} mensagens` : "uma mensagem"} sobre a aula bloqueada <strong>{g.titulo}</strong>
        </>
      );
    default: {
      const verbo =
        g.respostas === g.quantidade
          ? varios ? "responderam a você" : "respondeu a você"
          : varios ? "comentaram" : "comentou";
      return (
        <>
          <strong>{quemComentou(g.pessoas)}</strong> {verbo} em <strong>{g.titulo}</strong>
          {g.quantidade > 1 && <span className="text-zinc-500"> · {g.quantidade} novos</span>}
        </>
      );
    }
  }
}

/** Lista de avisos agrupados: comentários, bloqueios, desbloqueios e mensagens da moderação. */
export function ListaAvisos({ grupos, limite }: { grupos: GrupoNotificacao[]; limite?: number }) {
  const visiveis = limite ? grupos.slice(0, limite) : grupos;
  return (
    <ul className="flex flex-col gap-2">
      {visiveis.map((g) => (
        <li key={g.chave}>
          <Link
            href={g.link}
            className="flex items-center gap-3 rounded-xl bg-white/80 px-4 py-3 text-sm shadow-sm ring-1 ring-zinc-200 transition hover:ring-indigo-400 dark:bg-zinc-900/80 dark:ring-zinc-800"
          >
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base ${FUNDO[g.categoria]}`} aria-hidden="true">
              {ICONE[g.categoria]}
            </span>
            <span className="flex-1">
              <Texto g={g} />
              <span className="block text-xs text-zinc-500">{g.quando}</span>
            </span>
            <span className="text-indigo-600 dark:text-indigo-400" aria-hidden="true">
              →
            </span>
          </Link>
        </li>
      ))}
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
