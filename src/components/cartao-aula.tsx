import Link from "next/link";
import type { AulaCartao } from "@/lib/vitrine";
import { BotoesInteracao } from "./botoes-interacao";
import { BotaoSalvar } from "./botao-salvar";
import { resumoAnos } from "@/lib/anos-escolares";
import { siglaCompeticao } from "@/lib/competicoes";

/** Gradientes para aulas sem foto (escolhido pelo id, sempre o mesmo para a mesma aula). */
const GRADIENTES = [
  "from-indigo-500 via-violet-500 to-fuchsia-500",
  "from-sky-500 via-indigo-500 to-violet-600",
  "from-amber-400 via-orange-500 to-rose-500",
  "from-emerald-400 via-teal-500 to-sky-600",
  "from-fuchsia-500 via-rose-500 to-amber-400",
];

function gradiente(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return GRADIENTES[h % GRADIENTES.length];
}

export function CartaoAula({ aula, logado }: { aula: AulaCartao; logado: boolean }) {
  const publico = [resumoAnos(aula.anosEscolares), aula.duracaoMinutos ? `${aula.duracaoMinutos} min` : ""]
    .filter(Boolean)
    .join(" · ");
  const detalhes = [aula.kits[0], aula.linguagem].filter(Boolean);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-900/10 dark:border-zinc-800 dark:bg-zinc-900">
      <Link href={`/aulas/${aula.id}`} className="flex flex-1 flex-col">
        <div className="relative aspect-[16/10] overflow-hidden">
          {aula.foto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={aula.foto} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
          ) : (
            <div className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${gradiente(aula.id)}`}>
              <RoboArte />
            </div>
          )}
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            {aula.bloqueada && <Selo className="bg-red-600 text-white">⛔ Bloqueada</Selo>}
            {aula.adaptacao && <Selo className="bg-violet-600 text-white">🔁 Adaptação</Selo>}
            {aula.competicoes.slice(0, 2).map((c) => (
              <Selo key={c} className="bg-amber-400 text-amber-950">
                🏆 {siglaCompeticao(c)}
              </Selo>
            ))}
            {aula.nova && <Selo className="bg-amber-300 text-amber-950">Nova</Selo>}
            {aula.disciplinas.slice(0, 2).map((d) => (
              <Selo key={d.id} className="bg-white/90 text-zinc-900 backdrop-blur dark:bg-zinc-950/80 dark:text-zinc-100">
                {d.nome}
              </Selo>
            ))}
          </div>
        </div>
        <div className="flex flex-1 flex-col gap-2 p-4">
          <h3 className="line-clamp-2 font-bold leading-snug group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
            {aula.titulo}
          </h3>
          {publico && <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">{publico}</p>}
          {aula.objetivo && <p className="line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">{aula.objetivo}</p>}
          {detalhes.length > 0 && (
            <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
              {detalhes.map((d) => (
                <span key={d} className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                  {d}
                </span>
              ))}
            </div>
          )}
        </div>
      </Link>
      <div className="flex items-center justify-between gap-2 border-t border-zinc-100 px-4 py-3 dark:border-zinc-800">
        {aula.autor ? (
          <Link href={`/professores/${aula.autor.id}`} className="truncate text-xs text-zinc-500 hover:text-indigo-600 hover:underline dark:hover:text-indigo-400">
            por {aula.autor.nome}
          </Link>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-2">
          <BotoesInteracao
            aulaId={aula.id}
            logado={logado}
            inicial={{ curtidas: aula.curtidas, execucoes: aula.execucoes, curti: aula.curti, executei: aula.executei }}
          />
          {!aula.bloqueada && <BotaoSalvar aulaId={aula.id} salva={aula.salva} logado={logado} />}
        </div>
      </div>
    </article>
  );
}

function Selo({ children, className }: { children: React.ReactNode; className: string }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold shadow-sm ${className}`}>{children}</span>;
}

function RoboArte() {
  return (
    <svg viewBox="0 0 120 120" className="w-1/3 max-w-24 opacity-90 drop-shadow-lg transition duration-500 group-hover:scale-110" aria-hidden="true">
      <line x1="60" y1="14" x2="60" y2="28" stroke="white" strokeWidth="4" strokeLinecap="round" />
      <circle cx="60" cy="11" r="6" fill="#fde68a" />
      <rect x="22" y="28" width="76" height="58" rx="20" fill="white" />
      <rect x="33" y="40" width="54" height="30" rx="12" fill="#312e81" />
      <circle cx="48" cy="55" r="6" fill="#67e8f9" />
      <circle cx="72" cy="55" r="6" fill="#67e8f9" />
      <circle cx="44" cy="100" r="9" fill="#1e1b4b" stroke="white" strokeWidth="4" />
      <circle cx="76" cy="100" r="9" fill="#1e1b4b" stroke="white" strokeWidth="4" />
      <rect x="38" y="86" width="44" height="8" rx="4" fill="white" />
    </svg>
  );
}

/** Grade de cartões. */
export function GradeAulas({
  aulas,
  logado,
  rodape,
  numero,
}: {
  aulas: AulaCartao[];
  logado: boolean;
  /** Conteúdo extra abaixo de cada cartão (ex.: "Remover da pasta"). */
  rodape?: (aula: AulaCartao) => React.ReactNode;
  /** Número exibido no canto do cartão (ex.: posição da aula na pasta). */
  numero?: (aula: AulaCartao) => number;
}) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {aulas.map((a) => (
        <li key={a.id} className="relative flex flex-col gap-2">
          {numero && (
            <span
              className="absolute -left-2 -top-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600 text-sm font-extrabold text-white shadow-lg ring-4 ring-white dark:ring-zinc-950"
              aria-label={`Aula ${numero(a)}`}
            >
              {numero(a)}
            </span>
          )}
          <CartaoAula aula={a} logado={logado} />
          {rodape?.(a)}
        </li>
      ))}
    </ul>
  );
}
