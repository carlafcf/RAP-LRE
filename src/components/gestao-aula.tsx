"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { bloquear, desbloquear, enviarMensagemModeracao, excluirAula, type EstadoGestao } from "@/app/(site)/aulas/gestao";
import type { MensagemVisivel } from "@/lib/moderacao";

const campo =
  "w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 dark:border-zinc-700 dark:bg-zinc-900";
const botao = "inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition hover:-translate-y-0.5";

/** Ações sobre a aula: o autor edita e exclui; o admin exclui, bloqueia e desbloqueia. */
export function AcoesAula({
  aulaId,
  titulo,
  autor,
  admin,
  bloqueada,
}: {
  aulaId: string;
  titulo: string;
  autor: boolean;
  admin: boolean;
  bloqueada: boolean;
}) {
  const [painel, setPainel] = useState<"bloquear" | "desbloquear" | null>(null);
  const [estado, acaoBloquear, bloqueando] = useActionState<EstadoGestao, FormData>(bloquear, {});
  // Painel de bloqueio fecha sozinho quando o bloqueio dá certo (a página recarrega com a aula bloqueada).
  const painelAberto = painel === "bloquear" && bloqueada ? null : painel === "desbloquear" && !bloqueada ? null : painel;

  if (!autor && !admin) return null;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {autor && (
          <Link href={`/aulas/${aulaId}/editar`} className={`${botao} border-zinc-200 hover:border-indigo-400 dark:border-zinc-700`}>
            ✏️ Editar
          </Link>
        )}
        <form
          action={excluirAula}
          onSubmit={(e) => {
            if (!confirm(`Excluir a aula "${titulo}"? Fotos, comentários e curtidas também serão apagados. Não dá para desfazer.`)) {
              e.preventDefault();
            }
          }}
        >
          <input type="hidden" name="aulaId" value={aulaId} />
          <button className={`${botao} border-zinc-200 text-red-700 hover:border-red-400 dark:border-zinc-700 dark:text-red-400`}>🗑️ Excluir</button>
        </form>
        {admin && !bloqueada && (
          <button
            type="button"
            onClick={() => setPainel(painelAberto === "bloquear" ? null : "bloquear")}
            aria-expanded={painelAberto === "bloquear"}
            className={`${botao} border-red-200 bg-red-50 text-red-800 hover:border-red-400 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200`}
          >
            ⛔ Bloquear aula
          </button>
        )}
        {admin && bloqueada && (
          <button
            type="button"
            onClick={() => setPainel(painelAberto === "desbloquear" ? null : "desbloquear")}
            aria-expanded={painelAberto === "desbloquear"}
            className={`${botao} border-emerald-200 bg-emerald-50 text-emerald-800 hover:border-emerald-400 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200`}
          >
            ✅ Desbloquear aula
          </button>
        )}
      </div>

      {painelAberto === "bloquear" && (
        <form action={acaoBloquear} className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50/60 p-4 dark:border-red-900 dark:bg-red-950/30">
          <input type="hidden" name="aulaId" value={aulaId} />
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Motivo do bloqueio (o professor vai ver)
            <textarea name="motivo" required minLength={5} rows={3} placeholder="Ex.: as fotos mostram o rosto de alunos sem autorização de uso de imagem." className={campo} />
          </label>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            A aula deixa de aparecer para os outros professores. O autor recebe um aviso e pode conversar com a administração aqui na página.
          </p>
          {estado.erro && <p className="text-sm text-red-700">{estado.erro}</p>}
          <div className="flex gap-2">
            <button disabled={bloqueando} className="rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60">
              {bloqueando ? "Bloqueando..." : "Bloquear"}
            </button>
            <button type="button" onClick={() => setPainel(null)} className="rounded-xl px-4 py-2 text-sm font-semibold text-zinc-600 dark:text-zinc-300">
              Cancelar
            </button>
          </div>
        </form>
      )}

      {painelAberto === "desbloquear" && (
        <form action={desbloquear} className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
          <input type="hidden" name="aulaId" value={aulaId} />
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Mensagem para o professor (opcional)
            <textarea name="mensagem" rows={2} placeholder="Ex.: Obrigado pelos ajustes! A aula já está visível de novo." className={campo} />
          </label>
          <div className="flex gap-2">
            <button className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700">Desbloquear</button>
            <button type="button" onClick={() => setPainel(null)} className="rounded-xl px-4 py-2 text-sm font-semibold text-zinc-600 dark:text-zinc-300">
              Cancelar
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

/** Conversa privada entre o autor da aula bloqueada e a administração. */
export function ConversaModeracao({
  aulaId,
  mensagens,
  leitorId,
  podeEscrever,
  souAutor,
}: {
  aulaId: string;
  mensagens: MensagemVisivel[];
  leitorId: string;
  podeEscrever: boolean;
  souAutor: boolean;
}) {
  const [estado, acao, pendente] = useActionState<EstadoGestao, FormData>(enviarMensagemModeracao, {});
  const [texto, setTexto] = useState("");
  const fim = useRef<HTMLDivElement>(null);
  const ultimoOk = useRef(estado.ok);

  useEffect(() => {
    if (estado.ok && estado.ok !== ultimoOk.current) {
      ultimoOk.current = estado.ok;
      setTexto("");
    }
  }, [estado.ok]);

  useEffect(() => {
    fim.current?.scrollIntoView({ block: "nearest" });
  }, [mensagens.length]);

  return (
    <section id="moderacao" className="flex scroll-mt-6 flex-col gap-4 rounded-[1.75rem] border border-zinc-200 p-5 sm:p-6 dark:border-zinc-800">
      <div>
        <h2 className="text-xl font-extrabold tracking-tight">Conversa com a administração</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {souAutor
            ? "Só você e os administradores veem esta conversa. Conte o que mudou ou tire dúvidas sobre o bloqueio."
            : "Só o autor da aula e os administradores veem esta conversa."}
        </p>
      </div>

      <div className="flex max-h-[28rem] flex-col gap-3 overflow-y-auto rounded-2xl bg-zinc-50 p-4 dark:bg-zinc-900/60">
        {mensagens.map((m) =>
          m.tipo !== "MENSAGEM" ? (
            <div
              key={m.id}
              className={`mx-auto max-w-md rounded-xl px-4 py-2 text-center text-xs ${
                m.tipo === "BLOQUEIO"
                  ? "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200"
                  : "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"
              }`}
            >
              <strong>{m.tipo === "BLOQUEIO" ? "⛔ Aula bloqueada" : "✅ Aula desbloqueada"}</strong> por {m.autor.nome} · {m.quando}
              <span className="mt-1 block whitespace-pre-wrap text-sm">{m.texto}</span>
            </div>
          ) : (
            <div key={m.id} className={`flex flex-col gap-1 ${m.autor.id === leitorId ? "items-end" : "items-start"}`}>
              <span className="px-1 text-xs text-zinc-500">
                {m.autor.id === leitorId ? "Você" : m.autor.nome}
                {m.autor.admin && m.autor.id !== leitorId && " (administração)"} · {m.quando}
              </span>
              <p
                className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm ${
                  m.autor.id === leitorId
                    ? "rounded-br-md bg-indigo-600 text-white"
                    : "rounded-bl-md bg-white shadow-sm ring-1 ring-zinc-200 dark:bg-zinc-800 dark:ring-zinc-700"
                }`}
              >
                {m.texto}
              </p>
            </div>
          ),
        )}
        <div ref={fim} />
      </div>

      {podeEscrever ? (
        <form action={acao} className="flex flex-col gap-2">
          <input type="hidden" name="aulaId" value={aulaId} />
          <textarea
            name="texto"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) e.currentTarget.form?.requestSubmit();
            }}
            rows={3}
            maxLength={2000}
            placeholder={souAutor ? "Ex.: Troquei as fotos por outras sem o rosto dos alunos. Pode revisar?" : "Escreva para o professor..."}
            className={campo}
          />
          {estado.erro && <p className="text-sm text-red-600">{estado.erro}</p>}
          <button
            disabled={pendente || !texto.trim()}
            className="self-end rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {pendente ? "Enviando..." : "Enviar mensagem"}
          </button>
        </form>
      ) : (
        <p className="text-sm text-zinc-500">A aula foi desbloqueada; a conversa fica guardada como histórico.</p>
      )}
    </section>
  );
}
