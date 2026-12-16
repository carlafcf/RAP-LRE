"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { atualizarAula, salvarAula, type EstadoForm } from "@/app/(site)/aulas/actions";
import type { DisciplinaComConteudos, RascunhoAula } from "@/lib/aulas";
import { idYoutube, miniatura } from "@/lib/videos";
import { ETAPAS, resumoAnos } from "@/lib/anos-escolares";
import { COMPETICOES, nomeCompeticao } from "@/lib/competicoes";
import { salvarRascunho } from "@/app/(site)/aulas/rascunhos";
import { gerarCodigoIa } from "@/app/(site)/aulas/codigo";
import { NIVEIS, rotuloNivel, type Nivel } from "@/lib/dificuldade";
import { VAZIO, temConteudo, type Rascunho } from "@/lib/formulario-aula";
import { temLogica } from "@/lib/logica";
import { LinkOuArquivo, UploadImagens, type ModoUpload } from "./upload";
import { IA_ATIVA } from "@/lib/recursos";

export type { Rascunho };

// ---------------------------------------------------------------------------
// Passos
// ---------------------------------------------------------------------------

const PASSOS = [
  { id: "ideia", titulo: "A ideia", resumo: "Título, objetivo e contexto" },
  { id: "disciplinas", titulo: "Disciplinas", resumo: "Com o que a aula se conecta" },
  { id: "robo", titulo: "O robô", resumo: "Fotos, kit, componentes e manual" },
  { id: "programacao", titulo: "Programação", resumo: "Linguagem e código" },
  { id: "atividade", titulo: "A atividade", resumo: "Passo a passo, materiais, fotos e vídeos" },
  { id: "revisar", titulo: "Revisar e publicar", resumo: "Confira tudo antes de publicar" },
] as const;

const KITS_COMUNS = ["LEGO SPIKE Prime", "LEGO SPIKE Essential", "Arduino Uno", "micro:bit", "Raspberry Pi", "ESP32"];
const LINGUAGENS_COMUNS = ["Blocos (Scratch)", "Blocos (MakeCode)", "Python", "MicroPython", "C++ (Arduino)", "JavaScript"];

const MODELO_ROTEIRO = `1. Abertura (10 min): apresente o desafio e pergunte à turma como resolveriam.
2. Montagem (20 min): em grupos, os alunos montam o robô seguindo o manual.
3. Programação (25 min): ...
4. Teste e ajustes (15 min): ...
5. Fechamento (10 min): cada grupo mostra o resultado e conta o que aprendeu.`;

const campo =
  "w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 dark:border-zinc-700 dark:bg-zinc-900";

// ---------------------------------------------------------------------------
// Componente principal
// ---------------------------------------------------------------------------

type PropsAssistente = {
  disciplinas: DisciplinaComConteudos[];
  modoUpload: ModoUpload;
  sugestoes: { kits: string[]; linguagens: string[] };
  /** Rascunho vindo da IA. */
  rascunho?: RascunhoAula;
  origemIa?: string;
  /** Edição de uma aula existente: começa com os dados dela e salva por cima. */
  edicao?: { aulaId: string; dados: Rascunho };
  /** Adaptação da aula de outro professor: começa com uma cópia e publica como aula nova, ligada à original. */
  adaptacao?: { origemId: string; dados: Rascunho };
  /** Rascunho salvo no servidor que o professor está continuando. */
  continuar?: { id: string; dados: Rascunho };
  /** Fotos e vídeos copiados da aula original (adaptação): já autorizados pelo autor dela. */
  midiaHerdada?: string[];
};

/**
 * Com Cache Components, o Next.js guarda a tela ao sair e a mostra igual ao voltar.
 * No cadastro, entrar por um link ou pelo menu deve começar do zero (o que não foi salvo como
 * rascunho se perde, e o assistente pergunta antes); só o botão Voltar do navegador restaura.
 */
export function AssistenteAula(props: PropsAssistente) {
  const { bfcacheId } = useRouter();
  return <Assistente key={bfcacheId} {...props} />;
}

function Assistente({
  disciplinas,
  modoUpload,
  sugestoes,
  rascunho,
  origemIa,
  edicao,
  adaptacao,
  continuar,
  midiaHerdada = [],
}: PropsAssistente) {
  const inicial = (): Rascunho => edicao?.dados ?? continuar?.dados ?? adaptacao?.dados ?? ({
    ...VAZIO,
    titulo: rascunho?.titulo ?? "",
    objetivo: rascunho?.objetivo ?? "",
    contextualizacao: rascunho?.contextualizacao ?? "",
    descricaoAtividade: rascunho?.descricaoAtividade ?? "",
    disciplinaIds: rascunho?.disciplinaIds ?? [],
    conteudoIds: rascunho?.conteudoIds ?? [],
    kits: rascunho?.kits ?? [],
    componentesRobo: rascunho?.componentesRobo ?? [],
    materiais: rascunho?.materiais ?? [],
    linguagem: rascunho?.linguagem ?? "",
    anosEscolares: rascunho?.anosEscolares ?? [],
    duracaoMinutos: rascunho?.duracaoMinutos ? String(rascunho.duracaoMinutos) : "",
    alunosPorKit: rascunho?.alunosPorKit ? String(rascunho.alunosPorKit) : "",
    competicoes: rascunho?.competicoes ?? [],
  });
  const [dados, setDados] = useState<Rascunho>(inicial);
  const [passo, setPasso] = useState(0);
  // Rascunho no servidor (não existe na edição de aula publicada).
  const [rascunhoId, setRascunhoId] = useState(continuar?.id);
  // O que já está salvo; o que vem da IA ou de uma adaptação ainda não foi salvo.
  const [ultimoSalvo, setUltimoSalvo] = useState(() => JSON.stringify(edicao || continuar ? inicial() : VAZIO));
  const [salvando, setSalvando] = useState(false);
  const [statusRascunho, setStatusRascunho] = useState<{ ok: boolean; texto: string }>();
  const publicando = useRef(false);
  const alterado = JSON.stringify(dados) !== ultimoSalvo && temConteudo(dados);
  const [aviso, setAviso] = useState<string>();
  const [estado, acao, pendente] = useActionState<EstadoForm, FormData>(edicao ? atualizarAula : salvarAula, {});
  const topo = useRef<HTMLDivElement>(null);

  // Avisa antes de fechar ou recarregar a página com alterações não salvas.
  useEffect(() => {
    if (!alterado) return;
    const avisar = (e: BeforeUnloadEvent) => {
      if (!publicando.current) e.preventDefault();
    };
    // Links do próprio site (menu, logo...) trocam de tela sem recarregar: pergunta antes.
    const aoClicar = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      if (link.origin !== window.location.origin) return;
      if (!window.confirm("Você tem alterações que não foram salvas. Sair mesmo assim?\n\nPara guardar, use \"Salvar rascunho\".")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", avisar);
    document.addEventListener("click", aoClicar, true);
    return () => {
      window.removeEventListener("beforeunload", avisar);
      document.removeEventListener("click", aoClicar, true);
    };
  }, [alterado]);

  async function guardarRascunho() {
    if (dados.titulo.trim().length < 3) {
      setPasso(0);
      setAviso("Dê um título à aula para salvar o rascunho (mínimo de 3 letras).");
      return;
    }
    setSalvando(true);
    setStatusRascunho(undefined);
    try {
      const r = await salvarRascunho({ id: rascunhoId, dados, promptIa: origemIa, adaptadaDeId: adaptacao?.origemId });
      if (r.erro !== undefined) {
        setStatusRascunho({ ok: false, texto: r.erro });
        return;
      }
      setRascunhoId(r.id);
      setUltimoSalvo(JSON.stringify(dados));
      const hora = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
      setStatusRascunho({ ok: true, texto: `Rascunho salvo às ${hora}. Continue depois em Cadastrar aula.` });
      // Recarregar a página continua deste rascunho.
      window.history.replaceState(null, "", `/aulas/nova?rascunho=${r.id}`);
    } catch {
      setStatusRascunho({ ok: false, texto: "Não foi possível salvar o rascunho. Verifique a conexão e tente de novo." });
    } finally {
      setSalvando(false);
    }
  }

  const mudar = <K extends keyof Rascunho>(campo: K, valor: Rascunho[K]) => setDados((d) => ({ ...d, [campo]: valor }));

  function irPara(n: number) {
    if (n > 0 && dados.titulo.trim().length < 3) {
      setPasso(0);
      setAviso("Dê um título à aula para continuar (mínimo de 3 letras).");
      return;
    }
    setAviso(undefined);
    setPasso(n);
    topo.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const completude = itensDeCompletude(dados);
  const feitos = completude.filter((i) => i.ok).length;

  return (
    <div ref={topo} className="grid scroll-mt-6 gap-6 lg:grid-cols-[260px_1fr] lg:gap-10">
      {/* Etapas */}
      <nav aria-label="Etapas do cadastro" className="lg:sticky lg:top-6 lg:self-start">
        <div className="mb-3 flex items-center justify-between text-xs font-semibold text-zinc-500 lg:hidden">
          <span>
            Passo {passo + 1} de {PASSOS.length}
          </span>
          <span>{PASSOS[passo].titulo}</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-zinc-200 lg:hidden dark:bg-zinc-800">
          <div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${((passo + 1) / PASSOS.length) * 100}%` }} />
        </div>
        <ol className="hidden flex-col gap-1 lg:flex">
          {PASSOS.map((p, i) => {
            const ativo = i === passo;
            const feito = i < passo;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => irPara(i)}
                  aria-current={ativo ? "step" : undefined}
                  className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition ${ativo ? "bg-indigo-50 dark:bg-indigo-950/50" : "hover:bg-zinc-100 dark:hover:bg-zinc-900"}`}
                >
                  <span
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      ativo ? "bg-indigo-600 text-white" : feito ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200" : "bg-zinc-200 text-zinc-500 dark:bg-zinc-800"
                    }`}
                  >
                    {feito ? "✓" : i + 1}
                  </span>
                  <span className="flex flex-col">
                    <span className={`text-sm font-semibold ${ativo ? "text-indigo-700 dark:text-indigo-300" : ""}`}>{p.titulo}</span>
                    <span className="text-xs text-zinc-500">{p.resumo}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="mt-6 hidden rounded-xl border border-zinc-200 p-4 lg:block dark:border-zinc-800">
          <MedidorCompletude feitos={feitos} total={completude.length} />
        </div>
      </nav>

      {/* Conteúdo do passo */}
      <div className="flex min-w-0 flex-col gap-6">
        <div className="rounded-[1.75rem] border border-zinc-200 bg-white p-5 shadow-sm sm:p-8 dark:border-zinc-800 dark:bg-zinc-950">
          {passo === 0 && <PassoIdeia dados={dados} mudar={mudar} aviso={aviso} />}
          {passo === 1 && <PassoDisciplinas dados={dados} mudar={mudar} disciplinas={disciplinas} />}
          {passo === 2 && <PassoRobo dados={dados} mudar={mudar} modoUpload={modoUpload} sugestoes={sugestoes.kits} />}
          {passo === 3 && <PassoProgramacao dados={dados} mudar={mudar} modoUpload={modoUpload} sugestoes={sugestoes.linguagens} />}
          {passo === 4 && <PassoAtividade dados={dados} mudar={mudar} modoUpload={modoUpload} />}
          {passo === 5 && (
            <PassoRevisar dados={dados} disciplinas={disciplinas} completude={completude} irPara={irPara}>
              <form
                action={acao}
                onSubmit={() => {
                  publicando.current = true;
                }}
                className="flex flex-col gap-3"
              >
                <CamposOcultos dados={dados} origemIa={origemIa} />
                {midiaNova(dados, midiaHerdada) && (
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
                    <input type="checkbox" name="autorizacaoImagem" required className="mt-0.5 h-4 w-4 accent-indigo-600" />
                    <span>
                      {temMidiaHerdada(dados, midiaHerdada) && <>As fotos e vídeos copiados da aula original já foram autorizados pelo autor dela. </>}
                      Confirmo que as fotos e vídeos {temMidiaHerdada(dados, midiaHerdada) && "que eu adicionei "}
                      <strong>não mostram rostos de alunos</strong> ou que tenho a{" "}
                      <strong>autorização de uso de imagem</strong> assinada pelos responsáveis, conforme os{" "}
                      <a href="/termos" target="_blank" className="font-semibold underline">
                        termos de uso
                      </a>
                      .
                    </span>
                  </label>
                )}
                {edicao && <input type="hidden" name="aulaId" value={edicao.aulaId} />}
                {adaptacao && <input type="hidden" name="adaptadaDeId" value={adaptacao.origemId} />}
                {rascunhoId && <input type="hidden" name="rascunhoId" value={rascunhoId} />}
                {estado.erro && (
                  <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:bg-red-950/60 dark:text-red-300">
                    {estado.erro}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={pendente}
                  className="self-start rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:-translate-y-0.5 hover:bg-indigo-700 disabled:opacity-60"
                >
                  {pendente ? "Salvando..." : edicao ? "Salvar alterações" : adaptacao ? "Publicar adaptação" : "Publicar aula"}
                </button>
              </form>
            </PassoRevisar>
          )}
        </div>

        {/* Navegação */}
        {passo < PASSOS.length - 1 && (
          <div className="flex items-center justify-between gap-3">
            {passo > 0 ? (
              <button type="button" onClick={() => irPara(passo - 1)} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900">
                ← Voltar
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-3">
              {passo > 0 && (
                <button type="button" onClick={() => irPara(passo + 1)} className="text-sm font-semibold text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200">
                  Pular esta etapa
                </button>
              )}
              <button
                type="button"
                onClick={() => irPara(passo + 1)}
                className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:-translate-y-0.5 hover:bg-indigo-700"
              >
                {passo === PASSOS.length - 2 ? "Revisar aula" : "Próximo"} →
              </button>
            </div>
          </div>
        )}
        {passo === PASSOS.length - 1 && (
          <button type="button" onClick={() => irPara(passo - 1)} className="self-start rounded-xl px-4 py-2.5 text-sm font-semibold text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900">
            ← Voltar
          </button>
        )}
        {!edicao && (
          <div className="flex flex-wrap items-center gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-800">
            <button
              type="button"
              onClick={guardarRascunho}
              disabled={salvando || (!alterado && Boolean(rascunhoId))}
              className="rounded-xl border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:border-indigo-400 hover:text-indigo-700 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            >
              {salvando ? "Salvando..." : "💾 Salvar rascunho"}
            </button>
            <p
              role="status"
              className={`text-xs ${statusRascunho && !statusRascunho.ok ? "text-red-600 dark:text-red-400" : "text-zinc-500"}`}
            >
              {statusRascunho?.texto ??
                (rascunhoId
                  ? alterado
                    ? "Há alterações que ainda não foram salvas no rascunho."
                    : "Tudo salvo no rascunho."
                  : "Ainda não terminou? Salve como rascunho e continue depois, em qualquer aparelho. Só você vê.")}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

const midiasDe = (d: Rascunho) => [...d.fotosRobo.map((f) => f.url), ...d.fotosAtividade.map((f) => f.url), ...d.videos];
/** Há foto ou vídeo que não veio da aula original (precisa da confirmação de autorização de imagem). */
const midiaNova = (d: Rascunho, herdada: string[]) => midiasDe(d).some((m) => !herdada.includes(m));
const temMidiaHerdada = (d: Rascunho, herdada: string[]) => midiasDe(d).some((m) => herdada.includes(m));

type PropsPasso = { dados: Rascunho; mudar: <K extends keyof Rascunho>(campo: K, valor: Rascunho[K]) => void };

// ---------------------------------------------------------------------------
// Passo 1: a ideia
// ---------------------------------------------------------------------------

function PassoIdeia({ dados, mudar, aviso }: PropsPasso & { aviso?: string }) {
  return (
    <Etapa
      numero={1}
      titulo="Qual é a ideia da aula?"
      texto="Comece pelo essencial. Só o título é obrigatório; o resto você pode completar depois."
      dica={
        <>
          <p>
            <strong>Bom objetivo</strong> diz o que o aluno vai saber fazer no fim: “Usar estruturas de condição para
            fazer o robô desviar de obstáculos”.
          </p>
          <p>
            <strong>Contextualização</strong> é o problema do mundo real que motiva a aula: “Como os carros autônomos
            percebem pedestres?”.
          </p>
        </>
      }
    >
      <Campo rotulo="Título da aula" obrigatorio ajuda="Curto e que desperte curiosidade.">
        <input
          autoFocus
          value={dados.titulo}
          onChange={(e) => mudar("titulo", e.target.value)}
          placeholder="Ex.: Robô seguidor de linha com sensor de cor"
          maxLength={120}
          className={`${campo} text-base`}
        />
      </Campo>
      {aviso && dados.titulo.trim().length < 3 && <p className="text-sm font-semibold text-red-600">{aviso}</p>}
      <Campo rotulo="Objetivo" ajuda="O que os alunos vão aprender ou conseguir fazer?">
        <textarea
          value={dados.objetivo}
          onChange={(e) => mudar("objetivo", e.target.value)}
          rows={3}
          placeholder="Ex.: Programar o robô para seguir uma linha usando estruturas de condição."
          className={campo}
        />
      </Campo>
      <Campo rotulo="Contextualização" ajuda="Qual situação ou problema real a aula explora?">
        <textarea
          value={dados.contextualizacao}
          onChange={(e) => mudar("contextualizacao", e.target.value)}
          rows={4}
          placeholder="Ex.: Em fábricas, robôs seguem faixas no chão para levar peças de um lugar a outro..."
          className={campo}
        />
      </Campo>
      <ParaQuem dados={dados} mudar={mudar} />
      <Credito dados={dados} mudar={mudar} />
    </Etapa>
  );
}

/** Crédito para a aula, vídeo ou material em que esta aula se baseou. */
function Credito({ dados, mudar }: PropsPasso) {
  const [aberto, setAberto] = useState(Boolean(dados.baseadaEm || dados.baseadaEmUrl));
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <input
          type="checkbox"
          checked={aberto}
          onChange={(e) => {
            setAberto(e.target.checked);
            if (!e.target.checked) {
              mudar("baseadaEm", "");
              mudar("baseadaEmUrl", "");
            }
          }}
          className="mt-0.5 h-4 w-4 accent-indigo-600"
        />
        <span>
          <span className="font-bold">Esta aula foi baseada em outra aula, vídeo ou material?</span>
          <span className="block text-xs text-zinc-500">Opcional. Dê o crédito a quem teve a ideia antes: aparece na página da aula.</span>
        </span>
      </label>
      {aberto && (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Em quê?
            <input
              value={dados.baseadaEm}
              onChange={(e) => mudar("baseadaEm", e.target.value)}
              maxLength={300}
              placeholder="Ex.: vídeo “Robô seguidor de linha” do canal Robótica na Escola"
              className={`${campo} font-normal`}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Link (opcional)
            <input
              value={dados.baseadaEmUrl}
              onChange={(e) => mudar("baseadaEmUrl", e.target.value)}
              type="url"
              placeholder="https://www.youtube.com/..."
              className={`${campo} font-normal`}
            />
          </label>
        </div>
      )}
    </div>
  );
}

/** Escolha do nível de dificuldade (Fácil, Médio, Difícil), com opção de desmarcar. */
function EscolhaNivel({ rotulo, ajuda, valor, onChange }: { rotulo: string; ajuda: string; valor: Nivel | ""; onChange: (v: Nivel | "") => void }) {
  return (
    <Campo rotulo={rotulo} grupo ajuda={ajuda}>
      <div className="flex flex-wrap gap-2">
        {NIVEIS.map((n) => (
          <button
            key={n.codigo}
            type="button"
            aria-pressed={valor === n.codigo}
            onClick={() => onChange(valor === n.codigo ? "" : n.codigo)}
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
              valor === n.codigo ? "border-indigo-600 bg-indigo-600 text-white" : "border-zinc-300 hover:border-indigo-400 dark:border-zinc-700"
            }`}
          >
            {n.rotulo}
          </button>
        ))}
      </div>
    </Campo>
  );
}

/** "Para quem é a aula": anos escolares, duração e alunos por kit. */
function ParaQuem({ dados, mudar }: PropsPasso) {
  const alternarAno = (c: string) =>
    mudar("anosEscolares", dados.anosEscolares.includes(c) ? dados.anosEscolares.filter((x) => x !== c) : [...dados.anosEscolares, c]);
  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
      <p className="text-sm font-bold">Para quem é a aula?</p>
      <Campo rotulo="Ano(s) escolar(es)" grupo ajuda="Marque os anos para os quais a aula é indicada.">
        <div className="flex flex-col gap-2">
          {ETAPAS.map(({ etapa, anos }) => (
            <div key={etapa} className="flex flex-wrap items-center gap-1.5">
              <span className="w-32 shrink-0 text-xs font-semibold text-zinc-500">{etapa}</span>
              {anos.map((a) => {
                const ativo = dados.anosEscolares.includes(a.codigo);
                return (
                  <button
                    key={a.codigo}
                    type="button"
                    aria-pressed={ativo}
                    title={a.rotulo}
                    onClick={() => alternarAno(a.codigo)}
                    className={`min-w-11 rounded-full border px-2.5 py-1 text-sm font-semibold transition ${
                      ativo ? "border-indigo-600 bg-indigo-600 text-white" : "border-zinc-300 hover:border-indigo-400 dark:border-zinc-700"
                    }`}
                  >
                    {a.curto}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        {dados.anosEscolares.length > 0 && <span className="text-xs text-indigo-700 dark:text-indigo-300">{resumoAnos(dados.anosEscolares)}</span>}
      </Campo>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo rotulo="Duração (minutos)" grupo ajuda="Tempo total da aula.">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="number"
              inputMode="numeric"
              min={5}
              max={600}
              value={dados.duracaoMinutos}
              onChange={(e) => mudar("duracaoMinutos", e.target.value)}
              placeholder="Ex.: 50"
              aria-label="Duração em minutos"
              className={`${campo} w-28`}
            />
            {[50, 100, 150].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => mudar("duracaoMinutos", String(m))}
                className="rounded-full border border-zinc-300 px-2.5 py-1 text-xs font-semibold hover:border-indigo-400 dark:border-zinc-700"
              >
                {m} min
              </button>
            ))}
          </div>
        </Campo>
        <Campo rotulo="Alunos por kit" grupo ajuda="Quantos alunos trabalham juntos em cada robô.">
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={60}
            value={dados.alunosPorKit}
            onChange={(e) => mudar("alunosPorKit", e.target.value)}
            placeholder="Ex.: 4"
            aria-label="Alunos por kit"
            className={`${campo} w-28`}
          />
        </Campo>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Passo 2: disciplinas e conteúdos
// ---------------------------------------------------------------------------

function PassoDisciplinas({ dados, mudar, disciplinas }: PropsPasso & { disciplinas: DisciplinaComConteudos[] }) {
  const alternar = (lista: "disciplinaIds" | "conteudoIds", id: string) =>
    mudar(lista, dados[lista].includes(id) ? dados[lista].filter((x) => x !== id) : [...dados[lista], id]);

  return (
    <Etapa
      numero={2}
      titulo="Com quais disciplinas a aula se conecta?"
      texto="Marque as disciplinas e, se quiser, os conteúdos específicos. Pode marcar quantos quiser."
      dica={
        <p>
          Isso ajuda outros professores a encontrar sua aula. Ex.: um seguidor de linha pode ser de{" "}
          <strong>Computação → Lógica de programação</strong> e também de <strong>Matemática → Geometria</strong>. Não
          achou o que precisa?{" "}
          <a href="/propostas" target="_blank" className="font-semibold underline">
            Proponha uma disciplina ou conteúdo
          </a>
          .
        </p>
      }
    >
      {disciplinas.length === 0 ? (
        <p className="text-sm text-zinc-500">Ainda não há disciplinas cadastradas.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {disciplinas.map((d) => {
            const marcada = dados.disciplinaIds.includes(d.id);
            const conteudosMarcados = d.conteudos.filter((c) => dados.conteudoIds.includes(c.id)).length;
            return (
              <li
                key={d.id}
                className={`flex flex-col gap-3 rounded-2xl border p-4 transition ${
                  marcada || conteudosMarcados ? "border-indigo-300 bg-indigo-50/60 dark:border-indigo-800 dark:bg-indigo-950/30" : "border-zinc-200 dark:border-zinc-800"
                }`}
              >
                <label className="flex cursor-pointer items-center gap-3 font-bold">
                  <input
                    type="checkbox"
                    checked={marcada}
                    onChange={() => alternar("disciplinaIds", d.id)}
                    className="h-4 w-4 accent-indigo-600"
                  />
                  {d.nome}
                </label>
                {d.conteudos.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {d.conteudos.map((c) => {
                      const ativo = dados.conteudoIds.includes(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          aria-pressed={ativo}
                          onClick={() => alternar("conteudoIds", c.id)}
                          className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                            ativo
                              ? "border-indigo-600 bg-indigo-600 text-white"
                              : "border-zinc-300 text-zinc-600 hover:border-indigo-400 dark:border-zinc-700 dark:text-zinc-300"
                          }`}
                        >
                          {ativo ? "✓ " : "+ "}
                          {c.nome}
                        </button>
                      );
                    })}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Campo rotulo="Prepara para alguma competição?" grupo ajuda="Opcional. Marque se a aula ajuda a treinar para alguma competição de robótica.">
        <div className="flex flex-wrap gap-2">
          {COMPETICOES.map((c) => {
            const ativo = dados.competicoes.includes(c.codigo);
            return (
              <button
                key={c.codigo}
                type="button"
                aria-pressed={ativo}
                title={c.nome}
                onClick={() =>
                  mudar("competicoes", ativo ? dados.competicoes.filter((x) => x !== c.codigo) : [...dados.competicoes, c.codigo])
                }
                className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition ${
                  ativo ? "border-amber-500 bg-amber-400 text-amber-950" : "border-zinc-300 hover:border-amber-400 dark:border-zinc-700"
                }`}
              >
                🏆 {c.sigla}
                <span className="ml-1 hidden font-normal sm:inline">· {c.nome}</span>
              </button>
            );
          })}
        </div>
      </Campo>
    </Etapa>
  );
}

// ---------------------------------------------------------------------------
// Passo 3: o robô
// ---------------------------------------------------------------------------

function PassoRobo({ dados, mudar, modoUpload, sugestoes }: PropsPasso & { modoUpload: ModoUpload; sugestoes: string[] }) {
  return (
    <Etapa
      numero={3}
      titulo="Como é o robô?"
      texto="Mostre o robô pronto e diga o que é preciso para montá-lo."
      dica={
        <>
          <p>
            <strong>Fotos:</strong> uma de frente, uma de lado e uma dos detalhes (sensores, ligações) ajudam muito quem
            vai reproduzir.
          </p>
          <p>
            <strong>Kit/controlador:</strong> diga exatamente o que você usa, como “Raspberry Pi com Arduino” ou “LEGO
            SPIKE Prime”.
          </p>
        </>
      }
    >
      <Campo rotulo="Fotos do robô" grupo>
        <UploadImagens modo={modoUpload} valor={dados.fotosRobo} onChange={(v) => mudar("fotosRobo", v)} texto="Arraste fotos do robô para cá ou clique para escolher" />
      </Campo>
      <Campo rotulo="Kit(s) ou controlador utilizado" grupo ajuda="Digite e pressione Enter. Pode adicionar mais de um.">
        <ListaEtiquetas valor={dados.kits} onChange={(v) => mudar("kits", v)} sugestoes={[...new Set([...KITS_COMUNS, ...sugestoes])]} placeholder="Ex.: Arduino Uno" />
      </Campo>
      <Campo rotulo="Componentes do robô" grupo ajuda="Peças usadas na montagem: motores, sensores, rodas... Um item por linha, com quantidade.">
        <ListaItens valor={dados.componentesRobo} onChange={(v) => mudar("componentesRobo", v)} placeholder="Ex.: 2 motores médios" />
      </Campo>
      <EscolhaNivel
        rotulo="Dificuldade da montagem"
        ajuda="Quão difícil é montar este robô?"
        valor={dados.dificuldadeMontagem}
        onChange={(v) => mudar("dificuldadeMontagem", v)}
      />
      <Campo rotulo="Manual de montagem" grupo ajuda="Link (PDF, site, vídeo) ou arquivo PDF/imagem.">
        <LinkOuArquivo modo={modoUpload} valor={dados.manual} onChange={(v) => mudar("manual", v)} accept="application/pdf,image/*" />
      </Campo>
    </Etapa>
  );
}

// ---------------------------------------------------------------------------
// Passo 4: programação
// ---------------------------------------------------------------------------

function PassoProgramacao({ dados, mudar, modoUpload, sugestoes }: PropsPasso & { modoUpload: ModoUpload; sugestoes: string[] }) {
  const opcoes = [...new Set([...LINGUAGENS_COMUNS, ...sugestoes])];
  const [gerando, setGerando] = useState(false);
  const [resultado, setResultado] = useState<{ erro?: string; observacoes?: string }>();

  async function gerar() {
    if (dados.codigoTexto.trim() && !window.confirm("Substituir o código atual pelo que a IA vai gerar?")) return;
    setGerando(true);
    setResultado(undefined);
    try {
      const r = await gerarCodigoIa({
        titulo: dados.titulo,
        linguagem: dados.linguagem,
        kits: dados.kits,
        componentesRobo: dados.componentesRobo,
        logica: dados.logica,
      });
      if (r.erro !== undefined) return setResultado({ erro: r.erro });
      mudar("codigoTexto", r.codigo);
      mudar("codigoIa", true);
      setResultado({ observacoes: r.observacoes });
    } catch {
      setResultado({ erro: "Não foi possível falar com o servidor. Verifique a conexão e tente de novo." });
    } finally {
      setGerando(false);
    }
  }

  return (
    <Etapa
      numero={4}
      titulo="Como o robô é programado?"
      texto="Indique a linguagem, explique a lógica do robô e compartilhe o código."
      dica={
        <>
          <p>
            <strong>Sabe a lógica mas não a sintaxe?</strong> Explique com suas palavras (“se o sensor 1 for apertado, vira
            à direita”). Em breve, a IA vai poder escrever o código a partir dessa explicação.
          </p>
          <p>
            Já tem o código? Cole abaixo ou envie o link/arquivo. Se usou blocos, um link para o projeto (Scratch, MakeCode)
            funciona bem.
          </p>
        </>
      }
    >
      <Campo rotulo="Linguagem de programação" grupo>
        <div className="flex flex-wrap gap-2">
          {opcoes.map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={dados.linguagem === l}
              onClick={() => mudar("linguagem", dados.linguagem === l ? "" : l)}
              className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition ${
                dados.linguagem === l ? "border-indigo-600 bg-indigo-600 text-white" : "border-zinc-300 hover:border-indigo-400 dark:border-zinc-700"
              }`}
            >
              {l}
            </button>
          ))}
        </div>
        <input
          value={dados.linguagem}
          onChange={(e) => mudar("linguagem", e.target.value)}
          placeholder="Ou digite outra linguagem"
          className={`${campo} mt-2 sm:max-w-sm`}
        />
      </Campo>
      <EscolhaNivel
        rotulo="Dificuldade da programação"
        ajuda="Quão difícil é programar este robô? (pode ser diferente da montagem)"
        valor={dados.dificuldadeProgramacao}
        onChange={(v) => mudar("dificuldadeProgramacao", v)}
      />
      <Campo rotulo="Lógica do robô" ajuda="Explique com suas palavras o que o robô faz.">
        <textarea
          value={dados.logica.descricao}
          onChange={(e) => mudar("logica", { descricao: e.target.value })}
          rows={5}
          maxLength={5000}
          placeholder={"Ex.: Se os dois sensores de toque forem apertados, o robô anda para frente.\nSe só o sensor 1 for apertado, vira à direita.\nSe só o sensor 2 for apertado, vira à esquerda.\nSe nenhum for apertado, fica parado."}
          className={campo}
        />
      </Campo>
      <Campo rotulo="Código" grupo ajuda="Cole o código aqui.">
        <div className="mb-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={gerar}
            disabled={gerando || !IA_ATIVA}
            title={IA_ATIVA ? undefined : "Em breve"}
            className="rounded-xl bg-gradient-to-r from-fuchsia-600 to-indigo-600 px-4 py-2 text-sm font-bold text-white shadow-md shadow-indigo-600/20 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
          >
            {!IA_ATIVA ? "✨ Gerar código com IA (em breve)" : gerando ? "Escrevendo o código… (pode levar até 1 minuto)" : "✨ Gerar código com IA a partir da lógica"}
          </button>
          {IA_ATIVA && !dados.linguagem && <span className="text-xs text-zinc-500">Escolha a linguagem acima primeiro.</span>}
        </div>
        {resultado?.erro && (
          <p role="alert" className="mb-2 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:bg-red-950/60 dark:text-red-300">
            {resultado.erro}
          </p>
        )}
        <textarea
          value={dados.codigoTexto}
          onChange={(e) => mudar("codigoTexto", e.target.value)}
          rows={dados.codigoTexto ? 16 : 5}
          spellCheck={false}
          placeholder="Cole aqui o código da aula…"
          aria-label="Código"
          className={`${campo} font-mono text-[13px] leading-relaxed`}
        />
        {dados.codigoIa && dados.codigoTexto && (
          <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
            <p>
              ✨ <strong>Código gerado pela IA.</strong> Confira as portas e os nomes dos motores e teste no robô antes da aula.
              {resultado?.observacoes && <> {resultado.observacoes}</>}
            </p>
            <label className="mt-2 flex cursor-pointer items-center gap-2 font-semibold">
              <input type="checkbox" onChange={(e) => mudar("codigoIa", !e.target.checked)} className="h-4 w-4 accent-indigo-600" />
              Testei no robô e funcionou (tira o aviso da aula publicada)
            </label>
          </div>
        )}
      </Campo>
      <Campo rotulo="Link ou arquivo do código (opcional)" grupo ajuda="GitHub, Scratch, MakeCode, Drive ou o arquivo do projeto.">
        <LinkOuArquivo modo={modoUpload} valor={dados.codigo} onChange={(v) => mudar("codigo", v)} placeholder="https://..." />
      </Campo>
    </Etapa>
  );
}

// ---------------------------------------------------------------------------
// Passo 5: a atividade
// ---------------------------------------------------------------------------

function PassoAtividade({ dados, mudar, modoUpload }: PropsPasso & { modoUpload: ModoUpload }) {
  const [link, setLink] = useState("");
  const [erroVideo, setErroVideo] = useState<string>();

  function adicionarVideo() {
    const id = idYoutube(link);
    if (!id) return setErroVideo("Esse não parece um link de vídeo do YouTube.");
    if (dados.videos.some((v) => idYoutube(v) === id)) return setErroVideo("Esse vídeo já foi adicionado.");
    mudar("videos", [...dados.videos, link.trim()]);
    setLink("");
    setErroVideo(undefined);
  }

  return (
    <Etapa
      numero={5}
      titulo="Como a atividade acontece?"
      texto="Descreva o que o robô faz e como a aula se desenrola. Fotos e vídeos mostram a aula na prática."
      dica={
        <>
          <p>
            <strong>Roteiro com tempos</strong> ajuda muito: abertura, montagem, programação, testes e fechamento.
          </p>
          <p>
            <strong>Vídeos:</strong> envie para o YouTube (pode ser como <em>não listado</em>) e cole o link aqui.
          </p>
          <p>
            <strong>Imagem dos alunos:</strong> publique só com autorização de uso de imagem dos responsáveis.
          </p>
        </>
      }
    >
      <Campo rotulo="Descrição da atividade que o robô vai realizar" grupo>
        <textarea
          value={dados.descricaoAtividade}
          onChange={(e) => mudar("descricaoAtividade", e.target.value)}
          rows={9}
          placeholder="O que o robô faz? Como a aula se desenrola, etapa por etapa?"
          className={campo}
        />
        {!dados.descricaoAtividade.trim() && (
          <button
            type="button"
            onClick={() => mudar("descricaoAtividade", MODELO_ROTEIRO)}
            className="mt-2 self-start text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            Usar um modelo de roteiro
          </button>
        )}
      </Campo>
      <Campo
        rotulo="Materiais da atividade"
        grupo
        ajuda="O que precisa separar para a atividade, fora o robô: objetos da arena, blocos, caixas, fita... Um item por linha, com quantidade."
      >
        <ListaItens valor={dados.materiais} onChange={(v) => mudar("materiais", v)} placeholder="Ex.: 10 blocos coloridos (vermelho, verde e azul)" />
      </Campo>
      <Campo rotulo="Fotos da realização da atividade" grupo>
        <UploadImagens
          modo={modoUpload}
          valor={dados.fotosAtividade}
          onChange={(v) => mudar("fotosAtividade", v)}
          texto="Arraste fotos da aula acontecendo ou clique para escolher"
        />
      </Campo>
      <Campo rotulo="Vídeos (YouTube)" grupo ajuda="Cole o link do vídeo e clique em Adicionar. Aceita vídeos e Shorts.">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={link}
            onChange={(e) => {
              setLink(e.target.value);
              setErroVideo(undefined);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                adicionarVideo();
              }
            }}
            placeholder="https://www.youtube.com/watch?v=..."
            className={campo}
          />
          <button type="button" onClick={adicionarVideo} className="rounded-xl border border-zinc-300 px-4 py-2.5 text-sm font-semibold hover:border-indigo-400 dark:border-zinc-700">
            Adicionar
          </button>
        </div>
        {erroVideo && <p className="text-xs text-red-600">{erroVideo}</p>}
        {dados.videos.length > 0 && (
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {dados.videos.map((v) => {
              const id = idYoutube(v)!;
              return (
                <li key={v} className="relative overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={miniatura(id)} alt="Miniatura do vídeo" className="aspect-video w-full object-cover" />
                  <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-red-600 text-white shadow-lg">▶</span>
                  </span>
                  <button
                    type="button"
                    aria-label="Remover vídeo"
                    onClick={() => mudar("videos", dados.videos.filter((x) => x !== v))}
                    className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-xs text-white hover:bg-red-600"
                  >
                    ✕
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Campo>
    </Etapa>
  );
}

// ---------------------------------------------------------------------------
// Passo 6: revisar
// ---------------------------------------------------------------------------

type ItemCompletude = { rotulo: string; ok: boolean; passo: number };

function itensDeCompletude(d: Rascunho): ItemCompletude[] {
  return [
    { rotulo: "Título", ok: d.titulo.trim().length >= 3, passo: 0 },
    { rotulo: "Objetivo", ok: Boolean(d.objetivo.trim()), passo: 0 },
    { rotulo: "Contextualização", ok: Boolean(d.contextualizacao.trim()), passo: 0 },
    { rotulo: "Ano escolar", ok: d.anosEscolares.length > 0, passo: 0 },
    { rotulo: "Duração", ok: Boolean(d.duracaoMinutos), passo: 0 },
    { rotulo: "Disciplina ou conteúdo", ok: d.disciplinaIds.length + d.conteudoIds.length > 0, passo: 1 },
    { rotulo: "Fotos do robô", ok: d.fotosRobo.length > 0, passo: 2 },
    { rotulo: "Kit ou controlador", ok: d.kits.length > 0, passo: 2 },
    { rotulo: "Manual de montagem", ok: Boolean(d.manual.url), passo: 2 },
    { rotulo: "Linguagem", ok: Boolean(d.linguagem.trim()), passo: 3 },
    { rotulo: "Código", ok: Boolean(d.codigo.url || d.codigoTexto.trim()), passo: 3 },
    { rotulo: "Descrição da atividade", ok: Boolean(d.descricaoAtividade.trim()), passo: 4 },
    { rotulo: "Fotos ou vídeos da atividade", ok: d.fotosAtividade.length + d.videos.length > 0, passo: 4 },
  ];
}

function MedidorCompletude({ feitos, total }: { feitos: number; total: number }) {
  const pct = Math.round((feitos / total) * 100);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-semibold">Aula completa</span>
        <span className="font-bold tabular-nums text-indigo-600 dark:text-indigo-400">{pct}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-fuchsia-500 transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-xs text-zinc-500">Aulas mais completas aparecem com mais destaque no catálogo.</p>
    </div>
  );
}

function PassoRevisar({
  dados,
  disciplinas,
  completude,
  irPara,
  children,
}: {
  dados: Rascunho;
  disciplinas: DisciplinaComConteudos[];
  completude: ItemCompletude[];
  irPara: (n: number) => void;
  children: React.ReactNode;
}) {
  const nomes = disciplinas.flatMap((d) => [
    ...(dados.disciplinaIds.includes(d.id) ? [d.nome] : []),
    ...d.conteudos.filter((c) => dados.conteudoIds.includes(c.id)).map((c) => `${d.nome}: ${c.nome}`),
  ]);
  const faltando = completude.filter((i) => !i.ok);
  const fotos = [...dados.fotosRobo, ...dados.fotosAtividade];

  return (
    <Etapa numero={6} titulo="Tudo pronto?" texto="Confira o resumo da sua aula. Você pode voltar a qualquer etapa para ajustar.">
      <div className="flex flex-col gap-5">
        <MedidorCompletude feitos={completude.length - faltando.length} total={completude.length} />

        {faltando.length > 0 && (
          <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">
            <p className="mb-2 font-semibold">Ainda dá para completar (opcional):</p>
            <ul className="flex flex-wrap gap-2">
              {faltando.map((i) => (
                <li key={i.rotulo}>
                  <button type="button" onClick={() => irPara(i.passo)} className="rounded-full bg-white px-3 py-1 text-xs font-semibold shadow-sm hover:underline dark:bg-amber-900/60">
                    + {i.rotulo}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <article className="flex flex-col gap-4 rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
          <div className="flex flex-col gap-2">
            <h3 className="text-xl font-extrabold">{dados.titulo || "Sem título"}</h3>
            {nomes.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {nomes.map((n) => (
                  <span key={n} className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200">
                    {n}
                  </span>
                ))}
              </div>
            )}
          </div>
          {fotos.length > 0 && (
            <div className="flex gap-2 overflow-x-auto">
              {fotos.slice(0, 6).map((f) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={f.url} src={f.url} alt={f.nome} className="h-20 w-20 shrink-0 rounded-lg object-cover" />
              ))}
            </div>
          )}
          <Resumo rotulo="Objetivo" valor={dados.objetivo} />
          <Resumo rotulo="Contextualização" valor={dados.contextualizacao} />
          <Resumo rotulo="Descrição da atividade" valor={dados.descricaoAtividade} />
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <Dado rotulo="Kit(s)" valor={dados.kits.join(", ")} />
            <Dado rotulo="Linguagem" valor={dados.linguagem} />
            <Dado rotulo="Componentes do robô" valor={dados.componentesRobo.length ? `${dados.componentesRobo.length} itens` : ""} />
            <Dado rotulo="Materiais da atividade" valor={dados.materiais.length ? `${dados.materiais.length} itens` : ""} />
            <Dado rotulo="Manual" valor={dados.manual.url ? (dados.manual.nome ?? "Link") : ""} />
            <Dado rotulo="Lógica do robô" valor={temLogica(dados.logica) ? "explicada" : ""} />
            <Dado
              rotulo="Dificuldade"
              valor={[
                dados.dificuldadeMontagem && `montagem ${rotuloNivel(dados.dificuldadeMontagem).toLowerCase()}`,
                dados.dificuldadeProgramacao && `programação ${rotuloNivel(dados.dificuldadeProgramacao).toLowerCase()}`,
              ]
                .filter(Boolean)
                .join(" · ")}
            />
            <Dado rotulo="Baseada em" valor={dados.baseadaEm || dados.baseadaEmUrl} />
            <Dado
              rotulo="Código"
              valor={[dados.codigoTexto.trim() && (dados.codigoIa ? "escrito (gerado pela IA)" : "escrito"), dados.codigo.url && (dados.codigo.nome ?? "link")].filter(Boolean).join(" + ")}
            />
            <Dado rotulo="Vídeos" valor={dados.videos.length ? `${dados.videos.length} vídeo(s)` : ""} />
            <Dado rotulo="Ano escolar" valor={resumoAnos(dados.anosEscolares)} />
            <Dado
              rotulo="Duração e turma"
              valor={[dados.duracaoMinutos && `${dados.duracaoMinutos} min`, dados.alunosPorKit && `${dados.alunosPorKit} alunos por kit`]
                .filter(Boolean)
                .join(" · ")}
            />
            <Dado rotulo="Competições" valor={dados.competicoes.map(nomeCompeticao).join(", ")} />
          </dl>
        </article>

        {children}
      </div>
    </Etapa>
  );
}

function Resumo({ rotulo, valor }: { rotulo: string; valor: string }) {
  if (!valor.trim()) return null;
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">{rotulo}</p>
      <p className="line-clamp-4 whitespace-pre-wrap text-sm">{valor}</p>
    </div>
  );
}

function Dado({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div>
      <dt className="text-xs font-bold uppercase tracking-wide text-zinc-500">{rotulo}</dt>
      <dd className={valor ? "" : "text-zinc-400"}>{valor || "Não informado"}</dd>
    </div>
  );
}

/** Envia o rascunho no formato que a ação `salvarAula` espera. */
function CamposOcultos({ dados, origemIa }: { dados: Rascunho; origemIa?: string }) {
  return (
    <>
      {origemIa && <input type="hidden" name="promptIa" value={origemIa} />}
      <input type="hidden" name="titulo" value={dados.titulo} />
      <input type="hidden" name="objetivo" value={dados.objetivo} />
      <input type="hidden" name="contextualizacao" value={dados.contextualizacao} />
      <input type="hidden" name="descricaoAtividade" value={dados.descricaoAtividade} />
      {dados.disciplinaIds.map((id) => (
        <input key={id} type="hidden" name="disciplinaIds" value={id} />
      ))}
      {dados.conteudoIds.map((id) => (
        <input key={id} type="hidden" name="conteudoIds" value={id} />
      ))}
      <input type="hidden" name="fotosRobo" value={JSON.stringify(dados.fotosRobo)} />
      <input type="hidden" name="fotosAtividade" value={JSON.stringify(dados.fotosAtividade)} />
      <input type="hidden" name="manualUrl" value={dados.manual.url} />
      <input type="hidden" name="codigoUrl" value={dados.codigo.url} />
      <input type="hidden" name="codigoTexto" value={dados.codigoTexto} />
      <input type="hidden" name="codigoIa" value={dados.codigoIa ? "1" : ""} />
      <input type="hidden" name="logica" value={JSON.stringify(dados.logica)} />
      <input type="hidden" name="kits" value={dados.kits.join("\n")} />
      <input type="hidden" name="componentesRobo" value={dados.componentesRobo.join("\n")} />
      <input type="hidden" name="materiais" value={dados.materiais.join("\n")} />
      <input type="hidden" name="linguagem" value={dados.linguagem} />
      <input type="hidden" name="videos" value={dados.videos.join("\n")} />
      {dados.anosEscolares.map((a) => (
        <input key={a} type="hidden" name="anosEscolares" value={a} />
      ))}
      {dados.competicoes.map((c) => (
        <input key={c} type="hidden" name="competicoes" value={c} />
      ))}
      <input type="hidden" name="duracaoMinutos" value={dados.duracaoMinutos} />
      <input type="hidden" name="alunosPorKit" value={dados.alunosPorKit} />
      <input type="hidden" name="dificuldadeMontagem" value={dados.dificuldadeMontagem} />
      <input type="hidden" name="dificuldadeProgramacao" value={dados.dificuldadeProgramacao} />
      <input type="hidden" name="baseadaEm" value={dados.baseadaEm} />
      <input type="hidden" name="baseadaEmUrl" value={dados.baseadaEmUrl} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Peças de interface
// ---------------------------------------------------------------------------

function Etapa({
  numero,
  titulo,
  texto,
  dica,
  children,
}: {
  numero: number;
  titulo: string;
  texto: string;
  dica?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
          Passo {numero} de {PASSOS.length}
        </p>
        <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{titulo}</h2>
        <p className="text-zinc-600 dark:text-zinc-400">{texto}</p>
      </header>
      {dica && (
        <aside className="flex gap-3 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 p-4 text-sm text-amber-950 dark:from-amber-950/40 dark:to-orange-950/30 dark:text-amber-100">
          <span className="text-lg" aria-hidden="true">
            💡
          </span>
          <div className="flex flex-col gap-1.5">{dica}</div>
        </aside>
      )}
      <div className="flex flex-col gap-6">{children}</div>
    </section>
  );
}

function Campo({
  rotulo,
  obrigatorio,
  ajuda,
  grupo,
  children,
}: {
  rotulo: string;
  obrigatorio?: boolean;
  ajuda?: string;
  grupo?: boolean;
  children: React.ReactNode;
}) {
  const Tag = grupo ? "div" : "label";
  return (
    <Tag role={grupo ? "group" : undefined} aria-label={grupo ? rotulo : undefined} className="flex flex-col gap-1.5">
      <span className="text-sm font-bold">
        {rotulo}
        {obrigatorio && <span className="text-red-600"> *</span>}
      </span>
      {ajuda && <span className="-mt-1 text-xs text-zinc-500">{ajuda}</span>}
      {children}
    </Tag>
  );
}

/** Etiquetas (ex.: kits): digitar + Enter, com sugestões. */
function ListaEtiquetas({
  valor,
  onChange,
  sugestoes,
  placeholder,
}: {
  valor: string[];
  onChange: (v: string[]) => void;
  sugestoes: string[];
  placeholder: string;
}) {
  const [texto, setTexto] = useState("");
  const adicionar = (t: string) => {
    const limpo = t.trim();
    if (limpo && !valor.some((v) => v.toLowerCase() === limpo.toLowerCase())) onChange([...valor, limpo]);
    setTexto("");
  };
  const restantes = sugestoes.filter((s) => !valor.some((v) => v.toLowerCase() === s.toLowerCase())).slice(0, 8);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-200 bg-white p-2 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/15 dark:border-zinc-700 dark:bg-zinc-900">
        {valor.map((v) => (
          <span key={v} className="flex items-center gap-1 rounded-lg bg-indigo-100 py-1 pl-2.5 pr-1 text-sm font-semibold text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200">
            {v}
            <button type="button" aria-label={`Remover ${v}`} onClick={() => onChange(valor.filter((x) => x !== v))} className="rounded px-1 hover:bg-indigo-200 dark:hover:bg-indigo-900">
              ✕
            </button>
          </span>
        ))}
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              adicionar(texto);
            } else if (e.key === "Backspace" && !texto && valor.length) onChange(valor.slice(0, -1));
          }}
          onBlur={() => texto && adicionar(texto)}
          placeholder={valor.length ? "Adicionar outro..." : placeholder}
          className="min-w-40 flex-1 bg-transparent px-1.5 py-1 text-sm outline-none"
        />
      </div>
      {restantes.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-zinc-500">Sugestões:</span>
          {restantes.map((s) => (
            <button key={s} type="button" onClick={() => adicionar(s)} className="rounded-full border border-zinc-300 px-2.5 py-1 font-semibold text-zinc-600 hover:border-indigo-400 dark:border-zinc-700 dark:text-zinc-300">
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Lista de itens (ex.: materiais), um por linha, com adicionar/remover. */
function ListaItens({ valor, onChange, placeholder }: { valor: string[]; onChange: (v: string[]) => void; placeholder: string }) {
  const [texto, setTexto] = useState("");
  const adicionar = () => {
    if (texto.trim()) onChange([...valor, texto.trim()]);
    setTexto("");
  };
  return (
    <div className="flex flex-col gap-2">
      {valor.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {valor.map((v, i) => (
            <li key={`${v}-${i}`} className="flex items-center gap-2 rounded-xl bg-zinc-50 px-3 py-2 text-sm dark:bg-zinc-900">
              <span className="text-zinc-400" aria-hidden="true">
                •
              </span>
              <span className="flex-1">{v}</span>
              <button type="button" aria-label={`Remover ${v}`} onClick={() => onChange(valor.filter((_, j) => j !== i))} className="text-xs font-semibold text-zinc-500 hover:text-red-600">
                Remover
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              adicionar();
            }
          }}
          onBlur={adicionar}
          placeholder={placeholder}
          className={campo}
        />
        <button type="button" onClick={adicionar} className="rounded-xl border border-zinc-300 px-4 text-sm font-semibold hover:border-indigo-400 dark:border-zinc-700">
          Adicionar
        </button>
      </div>
    </div>
  );
}
