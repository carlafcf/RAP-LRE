"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { comentar, removerComentario, type EstadoComentario } from "@/app/(site)/aulas/comentarios";
import type { ComentarioVisivel } from "@/lib/comentarios";

const MAXIMO = 2000;

type Leitor = { id: string; nome: string; podeModerar: boolean } | null;

export function Comentarios({
  aulaId,
  autorAulaId,
  conversas,
  total,
  leitor,
}: {
  aulaId: string;
  autorAulaId: string | null;
  conversas: ComentarioVisivel[];
  total: number;
  leitor: Leitor;
}) {
  const caminho = usePathname();
  const [respondendo, setRespondendo] = useState<string | null>(null);

  return (
    <section id="comentarios" className="flex scroll-mt-6 flex-col gap-5">
      <h2 className="text-xl font-extrabold tracking-tight">
        Comentários <span className="text-zinc-400">({total})</span>
      </h2>

      {leitor ? (
        <FormularioComentario aulaId={aulaId} nome={leitor.nome} placeholder="Já aplicou esta aula? Conte como foi, tire dúvidas ou sugira adaptações." />
      ) : (
        <p className="rounded-2xl border border-dashed border-zinc-300 p-5 text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
          <Link href={`/entrar?voltar=${encodeURIComponent(caminho + "#comentarios")}`} className="font-semibold text-indigo-600 underline dark:text-indigo-400">
            Entre
          </Link>{" "}
          para comentar e conversar com outros professores.
        </p>
      )}

      {conversas.length === 0 ? (
        <p className="text-sm text-zinc-500">Ainda não há comentários. Seja o primeiro!</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {conversas.map((c) => (
            <li key={c.id} className="flex flex-col gap-3 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
              <Mensagem
                c={c}
                autorAulaId={autorAulaId}
                leitor={leitor}
                aoResponder={() => setRespondendo(respondendo === c.id ? null : c.id)}
              />
              {(c.respostas.length > 0 || respondendo === c.id || respondendo?.startsWith(`${c.id}:`)) && (
                <div className="ml-4 flex flex-col gap-3 border-l-2 border-zinc-100 pl-4 sm:ml-12 dark:border-zinc-800">
                  {c.respostas.map((r) => (
                    <Mensagem
                      key={r.id}
                      c={r}
                      autorAulaId={autorAulaId}
                      leitor={leitor}
                      pequeno
                      aoResponder={() => setRespondendo(`${c.id}:${r.id}`)}
                    />
                  ))}
                  {leitor && (respondendo === c.id || respondendo?.startsWith(`${c.id}:`)) && (
                    <FormularioComentario
                      key={respondendo}
                      aulaId={aulaId}
                      nome={leitor.nome}
                      paiId={respondendo.includes(":") ? respondendo.split(":")[1] : c.id}
                      inicial={
                        respondendo.includes(":")
                          ? `@${c.respostas.find((r) => r.id === respondendo.split(":")[1])?.autor.nome.split(" ")[0] ?? ""} `
                          : ""
                      }
                      placeholder={`Responder a ${c.autor.nome.split(" ")[0]}...`}
                      aoEnviar={() => setRespondendo(null)}
                      aoCancelar={() => setRespondendo(null)}
                      focar
                    />
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Avatar({ nome, pequeno }: { nome: string; pequeno?: boolean }) {
  const cores = ["bg-indigo-500", "bg-fuchsia-500", "bg-amber-500", "bg-emerald-500", "bg-sky-500", "bg-rose-500"];
  let h = 0;
  for (const ch of nome) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full font-bold text-white ${cores[h % cores.length]} ${pequeno ? "h-8 w-8 text-xs" : "h-10 w-10 text-sm"}`}
    >
      {nome.charAt(0).toUpperCase()}
    </span>
  );
}

function Mensagem({
  c,
  autorAulaId,
  leitor,
  pequeno,
  aoResponder,
}: {
  c: Omit<ComentarioVisivel, "respostas">;
  autorAulaId: string | null;
  leitor: Leitor;
  pequeno?: boolean;
  aoResponder: () => void;
}) {
  if (c.removido) {
    return <p id={`comentario-${c.id}`} className="scroll-mt-24 text-sm italic text-zinc-400">Comentário removido.</p>;
  }
  const podeRemover = leitor && (leitor.id === c.autor.id || leitor.podeModerar);
  return (
    <article id={`comentario-${c.id}`} className="flex scroll-mt-24 gap-3 rounded-xl target:bg-amber-50 target:ring-4 target:ring-amber-50 dark:target:bg-amber-950/40 dark:target:ring-amber-950/40">
      <Avatar nome={c.autor.nome} pequeno={pequeno} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
          <Link href={`/professores/${c.autor.id}`} className="font-bold hover:underline">
            {c.autor.nome}
          </Link>
          {c.autor.id === autorAulaId && (
            <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">
              Autor da aula
            </span>
          )}
          {c.autor.cidade && <span className="text-xs text-zinc-500">{c.autor.cidade}/{c.autor.estado}</span>}
          <time dateTime={c.criadoEm.toISOString()} className="text-xs text-zinc-500">
            · {c.quando}
          </time>
        </div>
        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{c.texto}</p>
        <div className="flex gap-4 text-xs font-semibold text-zinc-500">
          {leitor && (
            <button type="button" onClick={aoResponder} className="hover:text-indigo-600 dark:hover:text-indigo-400">
              Responder
            </button>
          )}
          {podeRemover && (
            <form
              action={removerComentario}
              onSubmit={(e) => {
                if (!confirm("Remover este comentário?")) e.preventDefault();
              }}
            >
              <input type="hidden" name="id" value={c.id} />
              <button className="hover:text-red-600">Remover</button>
            </form>
          )}
        </div>
      </div>
    </article>
  );
}

function FormularioComentario({
  aulaId,
  nome,
  paiId,
  inicial = "",
  placeholder,
  aoEnviar,
  aoCancelar,
  focar,
}: {
  aulaId: string;
  nome: string;
  paiId?: string;
  inicial?: string;
  placeholder: string;
  aoEnviar?: () => void;
  aoCancelar?: () => void;
  focar?: boolean;
}) {
  const [estado, acao, pendente] = useActionState<EstadoComentario, FormData>(comentar, {});
  const [texto, setTexto] = useState(inicial);
  const campo = useRef<HTMLTextAreaElement>(null);
  const ultimoOk = useRef(estado.ok);

  useEffect(() => {
    if (focar) {
      const t = campo.current;
      t?.focus();
      t?.setSelectionRange(t.value.length, t.value.length);
    }
  }, [focar]);

  // Depois de enviar com sucesso: limpa o campo e fecha a resposta.
  useEffect(() => {
    if (estado.ok && estado.ok !== ultimoOk.current) {
      ultimoOk.current = estado.ok;
      setTexto("");
      aoEnviar?.();
    }
  }, [estado.ok, aoEnviar]);

  return (
    <form action={acao} className="flex gap-3">
      <Avatar nome={nome} pequeno={Boolean(paiId)} />
      <div className="flex flex-1 flex-col gap-2">
        <input type="hidden" name="aulaId" value={aulaId} />
        {paiId && <input type="hidden" name="paiId" value={paiId} />}
        <textarea
          ref={campo}
          name="texto"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) e.currentTarget.form?.requestSubmit();
          }}
          rows={paiId ? 2 : 3}
          maxLength={MAXIMO}
          placeholder={placeholder}
          className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 dark:border-zinc-700 dark:bg-zinc-900"
        />
        {estado.erro && <p className="text-xs text-red-600">{estado.erro}</p>}
        <div className="flex items-center justify-end gap-3">
          {texto.length > MAXIMO * 0.8 && (
            <span className="mr-auto text-xs tabular-nums text-zinc-500">
              {texto.length}/{MAXIMO}
            </span>
          )}
          {aoCancelar && (
            <button type="button" onClick={aoCancelar} className="text-sm font-semibold text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200">
              Cancelar
            </button>
          )}
          <button
            disabled={pendente || !texto.trim()}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50"
          >
            {pendente ? "Enviando..." : paiId ? "Responder" : "Comentar"}
          </button>
        </div>
      </div>
    </form>
  );
}
