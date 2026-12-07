import { rotuloNivel } from "@/lib/dificuldade";
import { LogicaECodigo } from "@/components/logica-aula";
import { logicaParaSalvar, normalizarLogica } from "@/lib/logica";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { podeModerar, usuarioAtual } from "@/lib/sessao";
import { BotoesInteracao } from "@/components/botoes-interacao";
import { Compartilhar } from "@/components/compartilhar";
import { Comentarios } from "@/components/comentarios";
import { MarcarAvisosLidos } from "@/components/marcar-avisos-lidos";
import { comentariosDaAula } from "@/lib/comentarios";
import { idYoutube, linkEmbutido } from "@/lib/videos";
import { conversaDaAula, podeVerAula } from "@/lib/moderacao";
import { AcoesAula, ConversaModeracao } from "@/components/gestao-aula";
import { BotaoSalvar } from "@/components/botao-salvar";
import { Relatos } from "@/components/relatos";
import { relatosDaAula } from "@/lib/relatos";
import { resumoAnos } from "@/lib/anos-escolares";
import { nomeCompeticao, siglaCompeticao } from "@/lib/competicoes";
import { Denunciar } from "@/components/denunciar";

/** Título e descrição da aula para a prévia do link (a imagem vem de opengraph-image.tsx). */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const aula = await db.aula.findUnique({
    where: { id },
    select: { titulo: true, objetivo: true, bloqueada: true, autor: { select: { name: true } } },
  });
  if (!aula || aula.bloqueada) return { title: "Aula não encontrada · RAP-LRE" };
  const descricao = (aula.objetivo ?? "Plano de aula de robótica no RAP-LRE").slice(0, 200);
  return {
    title: `${aula.titulo} · RAP-LRE`,
    description: descricao,
    openGraph: {
      type: "article",
      title: aula.titulo,
      description: descricao,
      siteName: "RAP-LRE",
      locale: "pt_BR",
      ...(aula.autor && { authors: [aula.autor.name] }),
    },
    twitter: { card: "summary_large_image", title: aula.titulo, description: descricao },
  };
}

export default async function AulaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ salva?: string }>;
}) {
  const [{ id }, { salva }] = await Promise.all([params, searchParams]);
  const aula = await db.aula.findUnique({
    where: { id },
    include: {
      autor: { select: { name: true } },
      disciplinas: { select: { id: true, nome: true }, orderBy: { nome: "asc" } },
      conteudos: { select: { id: true, nome: true, disciplina: { select: { nome: true } } }, orderBy: { nome: "asc" } },
      arquivos: { orderBy: { criadoEm: "asc" } },
      curtidas: { select: { usuarioId: true } },
      execucoes: { select: { usuarioId: true, usuario: { select: { estado: true } } } },
      adaptadaDe: { select: { id: true, titulo: true, bloqueada: true, autor: { select: { name: true } } } },
      adaptacoes: {
        where: { bloqueada: false },
        orderBy: { criadoEm: "desc" },
        select: { id: true, titulo: true, autor: { select: { id: true, name: true, cidade: true, estado: true } } },
      },
    },
  });
  if (!aula) notFound();

  const u = await usuarioAtual();
  // Aula bloqueada: para os outros professores é como se não existisse.
  if (!podeVerAula(aula, u)) notFound();
  const logado = Boolean(u?.perfilCompleto);
  const souAutor = Boolean(u && u.id === aula.autorId);
  const souAdmin = u?.papel === "ADMIN";
  const [{ total, conversas }, avisosDaAula, mensagens, salvaPorMim] = await Promise.all([
    comentariosDaAula(aula.id),
    u ? db.notificacao.count({ where: { usuarioId: u.id, aulaId: aula.id, lida: false } }) : 0,
    souAutor || souAdmin ? conversaDaAula(aula.id) : Promise.resolve([]),
    u ? db.itemPasta.count({ where: { aulaId: aula.id, pasta: { usuarioId: u.id } } }).then(Boolean) : false,
  ]);
  const dadosRelatos = await relatosDaAula(aula.id);
  const jaDenunciou = u ? Boolean(await db.denuncia.count({ where: { aulaId: aula.id, autorId: u.id, status: "ABERTA" } })) : false;
  const estados = new Set(aula.execucoes.map((x) => x.usuario.estado).filter(Boolean));

  const fotosRobo = aula.arquivos.filter((a) => a.tipo === "FOTO_ROBO");
  const fotosAtividade = aula.arquivos.filter((a) => a.tipo === "FOTO_ATIVIDADE");

  return (
    <article className="flex flex-col gap-8">
      {salva && (
        <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
          Alterações salvas.
        </p>
      )}
      {aula.bloqueada && (
        <div className="flex flex-col gap-2 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-900 dark:border-red-900 dark:bg-red-950/50 dark:text-red-100">
          <p className="font-bold">⛔ Aula bloqueada pela administração — não está visível para os outros professores.</p>
          {aula.motivoBloqueio && (
            <p className="text-sm">
              <strong>Motivo:</strong> {aula.motivoBloqueio}
            </p>
          )}
          <a href="#moderacao" className="self-start text-sm font-semibold underline">
            {souAutor ? "Conversar com a administração" : "Ver conversa com o autor"}
          </a>
        </div>
      )}
      {(aula.adaptadaDeId || aula.adaptadaDeTitulo) && (
        <p className="rounded-2xl bg-violet-50 px-4 py-3 text-sm text-violet-950 dark:bg-violet-950/40 dark:text-violet-100">
          <span aria-hidden="true">🔁</span> Adaptada de{" "}
          {aula.adaptadaDe && !aula.adaptadaDe.bloqueada ? (
            <Link href={`/aulas/${aula.adaptadaDe.id}`} className="font-bold underline">
              {aula.adaptadaDe.titulo}
            </Link>
          ) : (
            <strong>{aula.adaptadaDeTitulo}</strong>
          )}
          {(aula.adaptadaDe?.autor?.name ?? aula.adaptadaDeAutor) && <>, de {aula.adaptadaDe?.autor?.name ?? aula.adaptadaDeAutor}</>}
          {(!aula.adaptadaDe || aula.adaptadaDe.bloqueada) && (
            <span className="text-violet-800/70 dark:text-violet-200/70"> (a aula original não está mais disponível)</span>
          )}
        </p>
      )}
      {(aula.baseadaEm || aula.baseadaEmUrl) && (
        <p className="rounded-2xl bg-sky-50 px-4 py-3 text-sm text-sky-950 dark:bg-sky-950/40 dark:text-sky-100">
          <span aria-hidden="true">💡</span> Baseada em{" "}
          {aula.baseadaEmUrl ? (
            <a href={aula.baseadaEmUrl} target="_blank" rel="noopener noreferrer nofollow" className="font-bold underline">
              {aula.baseadaEm || aula.baseadaEmUrl}
            </a>
          ) : (
            <strong>{aula.baseadaEm}</strong>
          )}
        </p>
      )}
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight">{aula.titulo}</h1>
        {aula.autor && (
          <p className="text-sm text-zinc-500">
            Por{" "}
            <Link href={`/professores/${aula.autorId}`} className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
              {aula.autor.name}
            </Link>
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {aula.disciplinas.map((d) => (
            <span key={d.id} className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200">
              {d.nome}
            </span>
          ))}
          {aula.competicoes.map((c) => (
            <Link
              key={c}
              href={`/aulas?competicao=${c}`}
              title={`Aula que prepara para: ${nomeCompeticao(c)}`}
              className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900 hover:bg-amber-200 dark:bg-amber-950 dark:text-amber-200"
            >
              🏆 {siglaCompeticao(c)}
            </Link>
          ))}
          {aula.conteudos.map((c) => (
            <span key={c.id} className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
              {c.disciplina.nome}: {c.nome}
            </span>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-1">
          <BotoesInteracao
            grande
            aulaId={aula.id}
            logado={logado}
            inicial={{
              curtidas: aula.curtidas.length,
              execucoes: aula.execucoes.length,
              curti: Boolean(u && aula.curtidas.some((c) => c.usuarioId === u.id)),
              executei: Boolean(u && aula.execucoes.some((x) => x.usuarioId === u.id)),
            }}
          />
          {!aula.bloqueada && <BotaoSalvar grande aulaId={aula.id} salva={salvaPorMim} logado={logado} />}
          <a
            href={`/aulas/${aula.id}/pdf`}
            download
            title="Baixar o plano de aula em PDF"
            className="flex items-center gap-2 rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-semibold text-zinc-600 transition hover:-translate-y-0.5 hover:border-indigo-300 hover:text-indigo-700 dark:border-zinc-700 dark:text-zinc-300"
          >
            📄 PDF
          </a>
          {!aula.bloqueada && (
            <Link
              href={logado ? `/aulas/${aula.id}/adaptar` : `/entrar?voltar=${encodeURIComponent(`/aulas/${aula.id}/adaptar`)}`}
              title="Criar a sua versão desta aula, com crédito ao autor"
              className="flex items-center gap-2 rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-semibold text-zinc-600 transition hover:-translate-y-0.5 hover:border-violet-300 hover:text-violet-700 dark:border-zinc-700 dark:text-zinc-300"
            >
              🔁 Adaptar
            </Link>
          )}
          {aula.execucoes.length > 0 && (
            <span className="text-sm text-zinc-500">
              Executada por {aula.execucoes.length} {aula.execucoes.length === 1 ? "professor" : "professores"}
              {estados.size > 0 && ` em ${estados.size} ${estados.size === 1 ? "estado" : "estados"}`}
            </span>
          )}
        </div>
        <AcoesAula aulaId={aula.id} titulo={aula.titulo} autor={souAutor} admin={souAdmin} bloqueada={aula.bloqueada} />
        {aula.origem === "IA" && (
          <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
            Plano de aula criado com ajuda de IA e revisado pelo professor.
          </p>
        )}
      </header>

      <Texto titulo="Objetivo" texto={aula.objetivo} />
      <Texto titulo="Contextualização" texto={aula.contextualizacao} />
      <Texto titulo="Descrição da atividade" texto={aula.descricaoAtividade} />

      <Galeria titulo="Fotos do robô" imagens={fotosRobo} />

      <dl className="grid gap-4 sm:grid-cols-2">
        <Item titulo="Ano escolar">{resumoAnos(aula.anosEscolares)}</Item>
        <Item titulo="Duração e turma">
          {[aula.duracaoMinutos && `${aula.duracaoMinutos} minutos`, aula.alunosPorKit && `${aula.alunosPorKit} alunos por kit`]
            .filter(Boolean)
            .join(" · ")}
        </Item>
        <Item titulo="Dificuldade da montagem">{rotuloNivel(aula.dificuldadeMontagem)}</Item>
        <Item titulo="Dificuldade da programação">{rotuloNivel(aula.dificuldadeProgramacao)}</Item>
        <Item titulo="Kit(s) ou controlador">{aula.kits.length > 0 && aula.kits.join(", ")}</Item>
        <Item titulo="Linguagem de programação">{aula.linguagem}</Item>
        <Item titulo="Manual de montagem">{aula.manualUrl && <LinkExterno url={aula.manualUrl} texto="Abrir manual" />}</Item>
        <Item titulo="Código">
          {aula.codigoUrl ? <LinkExterno url={aula.codigoUrl} texto="Abrir código" /> : aula.codigoTexto && <a href="#programacao" className="text-indigo-600 underline dark:text-indigo-400">Ver abaixo</a>}
        </Item>
      </dl>

      {(aula.componentesRobo.length > 0 || aula.materiais.length > 0) && (
        <div className="grid gap-6 sm:grid-cols-2">
          {aula.componentesRobo.length > 0 && (
            <section>
              <h2 className="mb-2 text-lg font-semibold">Componentes do robô</h2>
              <ul className="list-disc pl-5">
                {aula.componentesRobo.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </section>
          )}
          {aula.materiais.length > 0 && (
            <section>
              <h2 className="mb-2 text-lg font-semibold">Materiais da atividade</h2>
              <ul className="list-disc pl-5">
                {aula.materiais.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      <LogicaECodigo
        logica={logicaParaSalvar(normalizarLogica(aula.logica))}
        codigo={aula.codigoTexto}
        codigoIa={aula.codigoIa}
        linguagem={aula.linguagem}
      />

      <Galeria titulo="Realização da atividade" imagens={fotosAtividade} />
      <Videos links={aula.videos} />

      {!aula.bloqueada && (
        <Relatos
          aulaId={aula.id}
          execucoes={dadosRelatos.execucoes}
          relatos={dadosRelatos.relatos}
          resumo={dadosRelatos.resumo}
          duracaoPrevista={aula.duracaoMinutos}
          leitor={logado && u ? { id: u.id } : null}
          souAutor={souAutor}
        />
      )}

      {(aula.bloqueada || mensagens.length > 0) && u && (souAutor || souAdmin) && (
        <ConversaModeracao
          aulaId={aula.id}
          mensagens={mensagens}
          leitorId={u.id}
          podeEscrever={aula.bloqueada}
          souAutor={souAutor}
        />
      )}

      {!aula.bloqueada && (
        <>
          {aula.adaptacoes.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-bold">
                🔁 {aula.adaptacoes.length === 1 ? "1 adaptação desta aula" : `${aula.adaptacoes.length} adaptações desta aula`}
              </h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {aula.adaptacoes.map((a) => (
                  <li key={a.id}>
                    <Link href={`/aulas/${a.id}`} className="flex flex-col rounded-xl border border-zinc-200 px-4 py-3 text-sm transition hover:border-violet-400 dark:border-zinc-800">
                      <span className="font-semibold">{a.titulo}</span>
                      <span className="text-xs text-zinc-500">
                        por {a.autor?.name ?? "autor removido"}
                        {a.autor?.cidade && ` · ${a.autor.cidade}/${a.autor.estado}`}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <Compartilhar titulo={aula.titulo} caminho={`/aulas/${aula.id}`} />
          {!souAutor && <Denunciar aulaId={aula.id} logado={logado} jaDenunciou={jaDenunciou} />}
          <Comentarios
            aulaId={aula.id}
            autorAulaId={aula.autorId}
            conversas={conversas}
            total={total}
            leitor={logado && u ? { id: u.id, nome: u.name, podeModerar: podeModerar(u) } : null}
          />
        </>
      )}
      {avisosDaAula > 0 && <MarcarAvisosLidos aulaId={aula.id} />}
    </article>
  );
}

function Texto({ titulo, texto }: { titulo: string; texto: string | null }) {
  if (!texto) return null;
  return (
    <section>
      <h2 className="mb-2 text-lg font-semibold">{titulo}</h2>
      <div className="whitespace-pre-wrap leading-relaxed">{texto}</div>
    </section>
  );
}

function Item({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm font-semibold">{titulo}</dt>
      <dd className="text-zinc-700 dark:text-zinc-300">{children || <span className="text-zinc-400">Não informado</span>}</dd>
    </div>
  );
}

function LinkExterno({ url, texto }: { url: string; texto: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="text-indigo-600 underline dark:text-indigo-400">
      {texto}
    </a>
  );
}

function Galeria({ titulo, imagens }: { titulo: string; imagens: { id: string; url: string; nome: string }[] }) {
  if (imagens.length === 0) return null;
  return (
    <section>
      <h2 className="mb-2 text-lg font-semibold">{titulo}</h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {imagens.map((img) => (
          <li key={img.id}>
            <a href={img.url} target="_blank" rel="noopener noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt={img.nome} className="aspect-square w-full rounded-lg border border-zinc-200 object-cover dark:border-zinc-800" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Videos({ links }: { links: string[] }) {
  const ids = links.map(idYoutube).filter((id): id is string => Boolean(id));
  if (ids.length === 0) return null;
  return (
    <section>
      <h2 className="mb-2 text-lg font-semibold">Vídeos da atividade</h2>
      <ul className="grid gap-4 sm:grid-cols-2">
        {ids.map((id) => (
          <li key={id} className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
            <iframe
              src={linkEmbutido(id)}
              title="Vídeo da atividade"
              loading="lazy"
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              className="aspect-video w-full"
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
