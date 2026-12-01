"use client";

import { useEffect, useState } from "react";
import { Logo } from "./logo";

export type FotoEntrada = { id: string; url: string; legenda: string | null };

const INTERVALO = 6000;

/**
 * Painel visual da tela de entrada: fotos de alunos em aulas de robótica, trocando sozinhas.
 * As fotos são cadastradas pelo admin; sem fotos, mostra uma ilustração.
 */
export function PainelFotos({ fotos }: { fotos: FotoEntrada[] }) {
  const [atual, setAtual] = useState(0);

  useEffect(() => {
    if (fotos.length < 2) return;
    const t = setInterval(() => setAtual((i) => (i + 1) % fotos.length), INTERVALO);
    return () => clearInterval(t);
  }, [fotos.length]);

  const foto = fotos[atual];

  return (
    <div className="relative flex h-full min-h-56 flex-col justify-between gap-10 overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-6 text-white sm:p-10 lg:rounded-[2rem]">
      {foto ? (
        <>
          {/* key recria a imagem a cada troca, disparando a animação de entrada */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={foto.id} src={foto.url} alt={foto.legenda ?? "Alunos em aula de robótica"} className="animar-entrada absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-indigo-950/90 via-indigo-950/30 to-indigo-950/40" />
        </>
      ) : (
        <Ilustracao />
      )}

      <div className="relative">
        <Logo claro tamanho="lg" />
      </div>

      <div className="relative flex flex-col gap-4">
        <p className="max-w-md text-2xl font-bold leading-snug sm:text-3xl lg:text-4xl">
          Aulas de robótica feitas por professores, para professores.
        </p>
        <p className="max-w-md text-sm text-indigo-100 sm:text-base">
          Encontre planos de aula prontos, compartilhe os seus e crie novos com ajuda de IA.
        </p>
        <div className="flex min-h-6 items-center justify-between gap-4">
          {foto?.legenda && <p className="text-sm text-indigo-100/90">{foto.legenda}</p>}
          {fotos.length > 1 && (
            <div className="ml-auto flex gap-2" role="tablist" aria-label="Fotos">
              {fotos.map((f, i) => (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={i === atual}
                  aria-label={`Foto ${i + 1}`}
                  onClick={() => setAtual(i)}
                  className={`h-2 rounded-full transition-all ${i === atual ? "w-6 bg-white" : "w-2 bg-white/50 hover:bg-white/80"}`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Ilustração usada enquanto o admin não cadastra fotos. */
function Ilustracao() {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <svg className="absolute inset-0 h-full w-full opacity-15" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="grade" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M32 0H0V32" fill="none" stroke="white" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grade)" />
      </svg>
      <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-fuchsia-400/40 blur-3xl" />
      <div className="absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-indigo-400/40 blur-3xl" />

      {/* Robô */}
      <svg viewBox="0 0 220 220" className="absolute right-[8%] top-[18%] hidden w-[38%] max-w-72 drop-shadow-2xl sm:block">
        <line x1="110" y1="22" x2="110" y2="48" stroke="#fde68a" strokeWidth="6" strokeLinecap="round" />
        <circle cx="110" cy="18" r="10" fill="#fbbf24" />
        <rect x="40" y="48" width="140" height="104" rx="34" fill="#ffffff" />
        <rect x="58" y="68" width="104" height="56" rx="22" fill="#312e81" />
        <circle cx="88" cy="96" r="11" fill="#67e8f9" />
        <circle cx="132" cy="96" r="11" fill="#67e8f9" />
        <path d="M94 136 q16 10 32 0" stroke="#312e81" strokeWidth="6" fill="none" strokeLinecap="round" />
        <rect x="26" y="86" width="14" height="34" rx="7" fill="#c7d2fe" />
        <rect x="180" y="86" width="14" height="34" rx="7" fill="#c7d2fe" />
        <rect x="70" y="160" width="80" height="26" rx="13" fill="#e0e7ff" />
        <circle cx="84" cy="196" r="14" fill="#1e1b4b" stroke="#c7d2fe" strokeWidth="5" />
        <circle cx="136" cy="196" r="14" fill="#1e1b4b" stroke="#c7d2fe" strokeWidth="5" />
      </svg>

      {/* Cartão de código */}
      <div className="absolute left-[8%] top-[30%] hidden rotate-[-4deg] rounded-2xl bg-indigo-950/70 p-4 font-mono text-xs leading-relaxed text-indigo-100 shadow-2xl ring-1 ring-white/20 backdrop-blur md:block">
        <span className="text-fuchsia-300">se</span> distancia &lt; 20:
        <br />
        &nbsp;&nbsp;robo.<span className="text-cyan-300">parar</span>()
        <br />
        <span className="text-fuchsia-300">senão</span>:
        <br />
        &nbsp;&nbsp;robo.<span className="text-cyan-300">andar</span>(50)
      </div>

      {/* Engrenagem */}
      <svg viewBox="0 0 100 100" className="absolute right-[6%] top-[12%] hidden w-14 animate-[spin_18s_linear_infinite] text-amber-300 motion-reduce:animate-none lg:block">
        <path
          fill="currentColor"
          d="M43 5h14l2 11 8 3 9-6 10 10-6 9 3 8 11 2v14l-11 2-3 8 6 9-10 10-9-6-8 3-2 11H43l-2-11-8-3-9 6-10-10 6-9-3-8-11-2V43l11-2 3-8-6-9 10-10 9 6 8-3zM50 34a16 16 0 1 0 0 32 16 16 0 0 0 0-32z"
        />
      </svg>
    </div>
  );
}
