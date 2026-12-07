import { rascunhosDoUsuario } from "@/lib/rascunhos";
import { ListaRascunhos } from "@/components/lista-rascunhos";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ESTADOS } from "@/lib/estados";
import { usuarioAtual } from "@/lib/sessao";
import { ROTULO_ORDEM, buscarAulas, dadosLeitor, filtrosDaUrl, opcoesDeBusca, type Ordem } from "@/lib/vitrine";
import { BuscaAulas } from "@/components/busca-aulas";
import { GradeAulas } from "@/components/cartao-aula";
import { BotaoSeguir } from "@/components/botao-seguir";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const p = await db.user.findUnique({ where: { id }, select: { name: true, cidade: true, estado: true } });
  if (!p) return { title: "Professor não encontrado · RAP-LRE" };
  const titulo = `Aulas de robótica de ${p.name}`;
  const descricao = `Planos de aula de robótica publicados por ${p.name}${p.cidade ? ` (${p.cidade}/${p.estado})` : ""} no RAP-LRE.`;
  return { title: `${titulo} · RAP-LRE`, description: descricao, openGraph: { title: titulo, description: descricao } };
}

export default async function ProfessorPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const [{ id }, busca] = await Promise.all([params, searchParams]);
  const excluida = busca.excluida === "1";
  const professor = await db.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      cidade: true,
      estado: true,
      createdAt: true,
      email: true,
      mostrarEmail: true,
      interesses: { select: { nome: true }, orderBy: { nome: "asc" } },
      _count: { select: { aulas: { where: { bloqueada: false } }, seguidores: true, seguindo: true } },
      pastas: {
        where: { publica: true },
        orderBy: { criadoEm: "asc" },
        select: { id: true, nome: true, _count: { select: { itens: { where: { aula: { bloqueada: false } } } } } },
      },
    },
  });
  if (!professor) notFound();

  // Na página do professor, o padrão é mostrar as aulas que mais foram levadas para a sala.
  const ordem: Ordem = busca.ordem && busca.ordem in ROTULO_ORDEM ? (busca.ordem as Ordem) : "executadas";
  const filtros = { ...filtrosDaUrl(busca), autor: professor.id };

  const u = await usuarioAtual();
  const souEu = u?.id === professor.id;
  const leitor = await dadosLeitor(u?.perfilCompleto ? u.id : undefined);
  const [opcoes, aulas, execucoes, curtidas, sigo, rascunhos] = await Promise.all([
    opcoesDeBusca(professor.id),
    buscarAulas({ filtros, leitor, ordem, limite: 60, bloqueadasDe: souEu ? professor.id : undefined }),
    db.execucao.count({ where: { aula: { autorId: professor.id } } }),
    db.curtida.count({ where: { aula: { autorId: professor.id } } }),
    u ? db.seguidor.count({ where: { seguidorId: u.id, seguidoId: professor.id } }).then(Boolean) : false,
    souEu ? rascunhosDoUsuario(professor.id) : [],
  ]);
  const filtrando = Boolean(
    filtros.nome || filtros.disciplina || filtros.equipamento || filtros.linguagem || filtros.ano || filtros.duracaoMax || filtros.competicao,
  );
  const estado = ESTADOS.find((e) => e.uf === professor.estado)?.nome;

  return (
    <div className="flex flex-col gap-8">
      <header className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-6 text-white shadow-xl shadow-indigo-900/20 sm:p-10">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-fuchsia-400/40 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
          <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-white text-3xl font-extrabold text-indigo-700 shadow-lg" aria-hidden="true">
            {professor.name.charAt(0).toUpperCase()}
          </span>
          <div className="flex flex-1 flex-col gap-1.5">
            <p className="text-sm font-semibold uppercase tracking-widest text-indigo-200">Professor(a)</p>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{professor.name}</h1>
            {professor.cidade && (
              <p className="text-indigo-100">
                📍 {professor.cidade}, {estado}
              </p>
            )}
            {professor.mostrarEmail && (
              <p className="text-indigo-100">
                ✉️{" "}
                <a href={`mailto:${professor.email}`} className="font-semibold underline decoration-white/40 hover:decoration-white">
                  {professor.email}
                </a>
              </p>
            )}
            {professor.interesses.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1.5">
                {professor.interesses.map((i) => (
                  <span key={i.nome} className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold ring-1 ring-white/25">
                    {i.nome}
                  </span>
                ))}
              </div>
            )}
          </div>
          {!souEu && <BotaoSeguir professorId={professor.id} seguindo={sigo} logado={Boolean(leitor)} />}
          {souEu && (
            <Link href="/perfil" className="self-start rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold ring-1 ring-white/30 hover:bg-white/25 sm:self-center">
              Editar perfil
            </Link>
          )}
        </div>
        <dl className="relative mt-8 flex flex-wrap gap-x-10 gap-y-3 border-t border-white/20 pt-6">
          {[
            [professor._count.aulas, professor._count.aulas === 1 ? "plano de aula" : "planos de aula"],
            [execucoes, execucoes === 1 ? "execução em sala" : "execuções em sala"],
            [curtidas, curtidas === 1 ? "curtida" : "curtidas"],
            [professor._count.seguidores, professor._count.seguidores === 1 ? "seguidor" : "seguidores"],
          ].map(([n, rotulo]) => (
            <div key={String(rotulo)} className="flex items-baseline gap-2">
              <dt className="sr-only">{rotulo}</dt>
              <dd className="text-3xl font-extrabold tabular-nums">{n}</dd>
              <span className="text-sm text-indigo-100">{rotulo}</span>
            </div>
          ))}
          {souEu && (
            <Link href="/seguindo" className="flex items-baseline gap-2 rounded-lg hover:underline">
              <span className="text-3xl font-extrabold tabular-nums">{professor._count.seguindo}</span>
              <span className="text-sm text-indigo-100">seguindo →</span>
            </Link>
          )}
        </dl>
      </header>

      {professor.pastas.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-2xl font-extrabold tracking-tight">{souEu ? "Minhas pastas públicas" : "Pastas"}</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {professor.pastas.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/pastas/${p.id}`}
                  className="group flex items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <span className="flex items-center gap-2 font-bold group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                    <span aria-hidden="true">📁</span>
                    {p.nome}
                  </span>
                  <span className="shrink-0 text-sm text-zinc-500">
                    {p._count.itens} {p._count.itens === 1 ? "aula" : "aulas"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-5">
        {excluida && souEu && (
          <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
            Aula excluída.
          </p>
        )}
        <ListaRascunhos rascunhos={rascunhos} />
        <h2 className="text-2xl font-extrabold tracking-tight">
          {souEu ? "Meus planos de aula" : `Planos de aula de ${professor.name.split(" ")[0]}`}
        </h2>
        <div className="rounded-2xl border border-zinc-200 bg-zinc-50/60 p-4 sm:p-5 dark:border-zinc-800 dark:bg-zinc-900/40">
          <BuscaAulas opcoes={opcoes} valores={filtros} ordem={ordem} acao={`/professores/${professor.id}`} semAutor />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-zinc-600 dark:text-zinc-400">
          <p>
            {aulas.length} {aulas.length === 1 ? "aula" : "aulas"} · {ROTULO_ORDEM[ordem].toLowerCase()}
          </p>
          {filtrando && (
            <Link href={`/professores/${professor.id}`} className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
              Limpar filtros
            </Link>
          )}
        </div>
        {aulas.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
            {filtrando
              ? "Nenhuma aula encontrada com esses filtros."
              : souEu
                ? "Você ainda não publicou aulas."
                : "Este professor ainda não publicou aulas."}
            {souEu && !filtrando && (
              <>
                {" "}
                <Link href="/aulas/nova" className="font-semibold text-indigo-600 underline dark:text-indigo-400">
                  Cadastrar a primeira
                </Link>
              </>
            )}
          </div>
        ) : (
          <GradeAulas aulas={aulas} logado={Boolean(leitor)} />
        )}
      </section>
    </div>
  );
}
