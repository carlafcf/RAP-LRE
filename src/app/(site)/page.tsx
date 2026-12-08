import Link from "next/link";
import { IA_ATIVA } from "@/lib/recursos";
import { db } from "@/lib/db";
import { ESTADOS } from "@/lib/estados";
import { usuarioAtual } from "@/lib/sessao";
import { buscarAulas, dadosLeitor, opcoesDeBusca, type AulaCartao } from "@/lib/vitrine";
import { BuscaAulas } from "@/components/busca-aulas";
import { GradeAulas } from "@/components/cartao-aula";
import { BotaoMarcarTodosLidos, ListaAvisos } from "@/components/avisos";
import { avisosNaoLidos } from "@/lib/comentarios";

export default async function Home({ searchParams }: { searchParams: Promise<{ conta?: string }> }) {
  const contaExcluida = (await searchParams).conta === "excluida";
  const u = await usuarioAtual();
  const leitor = await dadosLeitor(u?.perfilCompleto ? u.id : undefined);
  const logado = Boolean(leitor);

  const [opcoes, avisosTodos, totais, bloqueadas] = await Promise.all([
    opcoesDeBusca(),
    leitor ? avisosNaoLidos(leitor.id) : Promise.resolve([]),
    Promise.all([
      db.aula.count({ where: { bloqueada: false } }),
      db.user.count({ where: { aulas: { some: { bloqueada: false } } } }),
      db.execucao.count({ where: { aula: { bloqueada: false } } }),
    ]),
    // Aulas bloqueadas do professor ficam no topo até serem resolvidas.
    leitor
      ? db.aula.findMany({
          where: { autorId: leitor.id, bloqueada: true },
          orderBy: { bloqueadaEm: "desc" },
          select: {
            id: true,
            titulo: true,
            motivoBloqueio: true,
            _count: { select: { notificacoes: { where: { usuarioId: leitor.id, lida: false, tipo: "MENSAGEM_MODERACAO" } } } },
          },
        })
      : Promise.resolve([]),
  ]);
  // Avisos de bloqueio já aparecem no quadro das aulas bloqueadas.
  const idsBloqueadas = new Set(bloqueadas.map((b) => b.id));
  const avisos = avisosTodos.filter((a) => !(a.aulaId && idsBloqueadas.has(a.aulaId) && a.categoria !== "comentarios"));

  // Seções sem repetir aulas: destaque → região → recém-chegadas.
  const mostradas: string[] = [];
  const naoMostradas = () => ({ id: { notIn: [...mostradas] } });
  const guardar = (l: AulaCartao[]) => (mostradas.push(...l.map((a) => a.id)), l);

  const destaque = guardar(await buscarAulas({ leitor, ordem: "relevancia", limite: 6 }));
  const nomeEstado = ESTADOS.find((e) => e.uf === leitor?.estado)?.nome;
  const daRegiao = leitor?.estado
    ? guardar(
        await buscarAulas({
          leitor,
          ordem: "executadas",
          limite: 3,
          onde: { AND: [naoMostradas(), { execucoes: { some: { usuario: { estado: leitor.estado } } } }] },
        }),
      )
    : [];
  const deQuemSigo = leitor
    ? guardar(
        await buscarAulas({
          leitor,
          ordem: "recentes",
          limite: 3,
          onde: { AND: [naoMostradas(), { autor: { seguidores: { some: { seguidorId: leitor.id } } } }] },
        }),
      )
    : [];
  const recentes = guardar(await buscarAulas({ leitor, ordem: "recentes", limite: 3, onde: naoMostradas() }));
  const personalizado = Boolean(leitor?.interesses.length);

  return (
    <div className="flex flex-col gap-14">
      {contaExcluida && (
        <p role="status" className="-mb-8 rounded-2xl bg-zinc-100 px-5 py-4 text-sm dark:bg-zinc-900">
          Sua conta foi excluída. Obrigado por ter participado do RAP-LRE!
        </p>
      )}
      {bloqueadas.length > 0 && (
        <section aria-label="Aulas bloqueadas" className="-mb-6 flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 sm:p-5 dark:border-red-900 dark:bg-red-950/40">
          <h2 className="font-bold text-red-900 dark:text-red-100">
            ⛔ {bloqueadas.length === 1 ? "Uma aula sua foi bloqueada" : `${bloqueadas.length} aulas suas foram bloqueadas`} pela administração
          </h2>
          <p className="text-sm text-red-900/80 dark:text-red-100/80">
            Enquanto estiver bloqueada, a aula não aparece para os outros professores. Converse com a administração para resolver.
          </p>
          <ul className="flex flex-col gap-2">
            {bloqueadas.map((b) => (
              <li key={b.id}>
                <Link
                  href={`/aulas/${b.id}#moderacao`}
                  className="flex flex-wrap items-center gap-3 rounded-xl bg-white px-4 py-3 text-sm shadow-sm ring-1 ring-red-200 transition hover:ring-red-400 dark:bg-zinc-900 dark:ring-red-900"
                >
                  <span className="flex-1">
                    <strong>{b.titulo}</strong>
                    {b.motivoBloqueio && <span className="block text-zinc-600 dark:text-zinc-400">Motivo: {b.motivoBloqueio}</span>}
                  </span>
                  {b._count.notificacoes > 0 && (
                    <span className="rounded-full bg-amber-200 px-2.5 py-0.5 text-xs font-bold text-amber-950">
                      {b._count.notificacoes} {b._count.notificacoes === 1 ? "mensagem nova" : "mensagens novas"}
                    </span>
                  )}
                  <span className="font-semibold text-red-700 dark:text-red-300">Abrir conversa →</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {avisos.length > 0 && (
        <section aria-label="Avisos" className="-mb-6 flex flex-col gap-3 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 p-4 ring-1 ring-amber-200 sm:p-5 dark:from-amber-950/40 dark:to-orange-950/30 dark:ring-amber-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold">
              🔔 {avisos.length === 1 ? "Você tem um aviso novo" : `Você tem ${avisos.length} avisos novos`}
            </h2>
            <div className="flex items-center gap-4">
              {avisos.length > 3 && (
                <Link href="/avisos" className="text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
                  Ver todos
                </Link>
              )}
              <BotaoMarcarTodosLidos />
            </div>
          </div>
          <ListaAvisos grupos={avisos} limite={3} />
        </section>
      )}
      {/* Destaque com busca */}
      <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 px-6 py-10 text-white shadow-xl shadow-indigo-900/20 sm:px-10 sm:py-14">
        <FundoDecorativo />
        <div className="relative flex flex-col gap-8">
          <div className="flex max-w-2xl flex-col gap-3">
            <p className="text-sm font-semibold uppercase tracking-widest text-indigo-200">Repositório de aulas de robótica</p>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              Encontre a próxima aula de robótica da sua turma
            </h1>
            <p className="text-indigo-100 sm:text-lg">
              Planos de aula testados por professores, com fotos, manual de montagem e código.
            </p>
          </div>
          <BuscaAulas opcoes={opcoes} variante="destaque" />
          {opcoes.disciplinas.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-indigo-200">Explorar:</span>
              {opcoes.disciplinas.slice(0, 8).map((d) => (
                <Link
                  key={d.id}
                  href={`/aulas?disciplina=${d.id}`}
                  className="rounded-full bg-white/15 px-3 py-1 text-sm font-medium ring-1 ring-white/25 backdrop-blur transition hover:bg-white/25"
                >
                  {d.nome}
                </Link>
              ))}
            </div>
          )}
          <dl className="flex flex-wrap gap-x-10 gap-y-3 border-t border-white/20 pt-6">
            {[
              [totais[0], totais[0] === 1 ? "plano de aula" : "planos de aula"],
              [totais[1], totais[1] === 1 ? "professor autor" : "professores autores"],
              [totais[2], totais[2] === 1 ? "execução em sala" : "execuções em sala"],
            ].map(([n, rotulo]) => (
              <div key={String(rotulo)} className="flex items-baseline gap-2">
                <dt className="sr-only">{rotulo}</dt>
                <dd className="text-3xl font-extrabold tabular-nums">{n}</dd>
                <span className="text-sm text-indigo-100">{rotulo}</span>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <Secao
        titulo={personalizado ? "Recomendadas para você" : "Em destaque"}
        subtitulo={
          personalizado
            ? "Com base nos seus interesses e no que outros professores estão executando."
            : "As aulas mais executadas e curtidas pelos professores."
        }
        link="/aulas?ordem=relevancia"
        aulas={destaque}
        logado={logado}
        vazio={<EstadoVazio />}
      />

      {daRegiao.length > 0 && (
        <Secao
          titulo={`Executadas em ${nomeEstado}`}
          subtitulo="Aulas que professores do seu estado já levaram para a sala."
          link="/aulas?ordem=executadas"
          aulas={daRegiao}
          logado={logado}
        />
      )}

      {deQuemSigo.length > 0 && (
        <Secao
          titulo="De quem você segue"
          subtitulo="As aulas mais recentes dos professores que você acompanha."
          link="/aulas?ordem=recentes"
          aulas={deQuemSigo}
          logado={logado}
        />
      )}

      {recentes.length > 0 && (
        <Secao titulo="Recém-chegadas" subtitulo="As últimas aulas compartilhadas." link="/aulas?ordem=recentes" aulas={recentes} logado={logado} />
      )}

      {/* Chamada para contribuir */}
      <section className="grid gap-6 overflow-hidden rounded-[2rem] border border-zinc-200 bg-gradient-to-br from-amber-50 via-white to-indigo-50 p-8 sm:grid-cols-[1fr_auto] sm:items-center sm:p-10 dark:border-zinc-800 dark:from-amber-950/30 dark:via-zinc-950 dark:to-indigo-950/40">
        <div className="flex flex-col gap-2">
          <h2 className="text-2xl font-extrabold tracking-tight">Tem uma aula que deu certo?</h2>
          <p className="text-zinc-600 dark:text-zinc-400">
            {IA_ATIVA
              ? "Compartilhe com outros professores ou peça para a IA montar um rascunho a partir da sua ideia."
              : "Compartilhe com outros professores. Em breve, a IA também vai poder montar um rascunho a partir da sua ideia."}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/aulas/nova" className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:-translate-y-0.5 hover:bg-indigo-700">
            Cadastrar aula
          </Link>
          {IA_ATIVA ? (
            <Link href="/aulas/gerar" className="rounded-xl border border-zinc-300 bg-white px-5 py-3 text-sm font-bold transition hover:-translate-y-0.5 dark:border-zinc-700 dark:bg-zinc-900">
              ✨ Gerar com IA
            </Link>
          ) : (
            <span aria-disabled="true" title="Em breve" className="cursor-not-allowed rounded-xl border border-zinc-200 bg-white px-5 py-3 text-sm font-bold text-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-600">
              ✨ Gerar com IA (em breve)
            </span>
          )}
        </div>
      </section>
    </div>
  );
}

function Secao({
  titulo,
  subtitulo,
  link,
  aulas,
  logado,
  vazio,
}: {
  titulo: string;
  subtitulo: string;
  link: string;
  aulas: AulaCartao[];
  logado: boolean;
  vazio?: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-extrabold tracking-tight">{titulo}</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{subtitulo}</p>
        </div>
        {aulas.length > 0 && (
          <Link href={link} className="text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
            Ver todas →
          </Link>
        )}
      </div>
      {aulas.length > 0 ? <GradeAulas aulas={aulas} logado={logado} /> : vazio}
    </section>
  );
}

function EstadoVazio() {
  return (
    <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
      Ainda não há aulas por aqui.{" "}
      <Link href="/aulas/nova" className="font-semibold text-indigo-600 underline dark:text-indigo-400">
        Cadastre a primeira
      </Link>
      .
    </div>
  );
}

function FundoDecorativo() {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <svg className="absolute inset-0 h-full w-full opacity-10" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="grade-inicio" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M32 0H0V32" fill="none" stroke="white" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grade-inicio)" />
      </svg>
      <div className="absolute -right-20 -top-24 h-80 w-80 rounded-full bg-fuchsia-400/40 blur-3xl" />
      <div className="absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-amber-300/25 blur-3xl" />
      <svg viewBox="0 0 220 220" className="absolute -right-6 top-6 hidden w-56 rotate-6 opacity-90 drop-shadow-2xl lg:block">
        <line x1="110" y1="22" x2="110" y2="48" stroke="#fde68a" strokeWidth="6" strokeLinecap="round" />
        <circle cx="110" cy="18" r="10" fill="#fbbf24" />
        <rect x="40" y="48" width="140" height="104" rx="34" fill="#ffffff" />
        <rect x="58" y="68" width="104" height="56" rx="22" fill="#312e81" />
        <circle cx="88" cy="96" r="11" fill="#67e8f9" />
        <circle cx="132" cy="96" r="11" fill="#67e8f9" />
        <path d="M94 136 q16 10 32 0" stroke="#312e81" strokeWidth="6" fill="none" strokeLinecap="round" />
      </svg>
    </div>
  );
}
