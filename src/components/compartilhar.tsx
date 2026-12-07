"use client";

import { useState } from "react";

/** Compartilhar uma aula (ou pasta) por WhatsApp, e-mail ou copiando o link. */
export function Compartilhar({
  titulo,
  caminho,
  tipo = "aula",
  descricao = "Envie esta aula para colegas ou para a coordenação.",
}: {
  titulo: string;
  caminho: string;
  tipo?: "aula" | "pasta";
  descricao?: string;
}) {
  const [copiado, setCopiado] = useState(false);
  // O endereço completo só existe no navegador (funciona em qualquer domínio onde o site estiver).
  const url = () => new URL(caminho, window.location.origin).toString();
  const texto = () =>
    tipo === "pasta"
      ? `Olha esta pasta de aulas de robótica: ${titulo}\n${url()}`
      : `Olha este plano de aula de robótica: ${titulo}\n${url()}`;
  const assunto = tipo === "pasta" ? `Pasta de aulas: ${titulo}` : `Plano de aula: ${titulo}`;

  const abrir = (link: string) => window.open(link, "_blank", "noopener,noreferrer");

  const botao =
    "flex flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:-translate-y-0.5 sm:flex-none";

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
      <div>
        <h2 className="text-lg font-bold">Compartilhar</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{descricao}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => abrir(`https://wa.me/?text=${encodeURIComponent(texto())}`)}
          className={`${botao} border-emerald-200 bg-emerald-50 text-emerald-800 hover:border-emerald-400 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
            <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3a.4.4 0 0 0 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.5-.3z" />
          </svg>
          WhatsApp
        </button>
        <button
          type="button"
          onClick={() =>
            (window.location.href = `mailto:?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(texto())}`)
          }
          className={`${botao} border-zinc-200 hover:border-indigo-400 dark:border-zinc-700`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="5" width="18" height="14" rx="2.5" />
            <path d="M4 7l8 6 8-6" strokeLinejoin="round" />
          </svg>
          E-mail
        </button>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url());
              setCopiado(true);
              setTimeout(() => setCopiado(false), 2500);
            } catch {
              window.prompt("Copie o link:", url());
            }
          }}
          className={`${botao} border-zinc-200 hover:border-indigo-400 dark:border-zinc-700`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
          </svg>
          <span aria-live="polite">{copiado ? "Link copiado!" : "Copiar link"}</span>
        </button>
      </div>
    </div>
  );
}
