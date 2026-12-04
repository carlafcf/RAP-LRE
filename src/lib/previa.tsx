/* eslint-disable @next/next/no-img-element -- o ImageResponse desenha <img> num PNG, não no navegador */
import { ImageResponse } from "next/og";

export const TAMANHO_PREVIA = { width: 1200, height: 630 };

/** Robozinho da marca, desenhado com SVG simples (o ImageResponse não lê componentes). */
function Robo({ tamanho }: { tamanho: number }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 40 40">
      <rect width="40" height="40" rx="11" fill="#ffffff" />
      <circle cx="20" cy="6.5" r="2.5" fill="#f59e0b" />
      <rect x="18.8" y="7" width="2.4" height="5" fill="#4f46e5" />
      <rect x="9" y="12" width="22" height="18" rx="6" fill="#4f46e5" />
      <circle cx="15.5" cy="20" r="2.6" fill="#ffffff" />
      <circle cx="24.5" cy="20" r="2.6" fill="#ffffff" />
      <rect x="13" y="31" width="14" height="3" rx="1.5" fill="#4f46e5" />
    </svg>
  );
}

/**
 * Imagem de prévia (WhatsApp, redes sociais, e-mail) no padrão visual do site.
 * Com `foto`, a foto do robô ocupa o lado direito.
 */
export function imagemDePrevia({
  titulo,
  etiquetas = [],
  rodape,
  foto,
}: {
  titulo: string;
  etiquetas?: string[];
  rodape?: string;
  foto?: string | null;
}) {
  const tituloCurto = titulo.length > 90 ? `${titulo.slice(0, 87)}…` : titulo;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 55%, #c026d3 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 64, flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Robo tamanho={64} />
            <div style={{ display: "flex", fontSize: 34, fontWeight: 800 }}>RAP-LRE</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <div style={{ display: "flex", fontSize: foto ? 54 : 66, fontWeight: 800, lineHeight: 1.12 }}>{tituloCurto}</div>
            {etiquetas.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                {etiquetas.slice(0, 4).map((e) => (
                  <div
                    key={e}
                    style={{
                      display: "flex",
                      fontSize: 26,
                      padding: "8px 18px",
                      borderRadius: 999,
                      background: "rgba(255,255,255,0.18)",
                      border: "2px solid rgba(255,255,255,0.35)",
                    }}
                  >
                    {e}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div style={{ display: "flex", fontSize: 26, color: "#e0e7ff" }}>{rodape ?? "Repositório de aulas de robótica"}</div>
        </div>
        {foto && (
          <div style={{ display: "flex", width: 430, height: "100%", padding: "48px 48px 48px 0" }}>
            <img src={foto} width={382} height={534} style={{ objectFit: "cover", borderRadius: 32 }} alt="" />
          </div>
        )}
      </div>
    ),
    TAMANHO_PREVIA,
  );
}
