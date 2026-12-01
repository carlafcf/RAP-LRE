/**
 * Vídeos das aulas: só links do YouTube.
 * Aceita os formatos comuns (watch?v=, youtu.be/, shorts/, embed/, live/) e guarda sempre o mesmo formato.
 */
const ID = /^[A-Za-z0-9_-]{11}$/;

export function idYoutube(link: string): string | null {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = url.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (url.pathname === "/watch") id = url.searchParams.get("v");
    else {
      const [, tipo, valor] = url.pathname.split("/");
      if (["shorts", "embed", "live", "v"].includes(tipo)) id = valor;
    }
  }
  return id && ID.test(id) ? id : null;
}

export const linkCanonico = (id: string) => `https://www.youtube.com/watch?v=${id}`;
/** Player sem cookies de rastreamento até o play. */
export const linkEmbutido = (id: string) => `https://www.youtube-nocookie.com/embed/${id}`;
export const miniatura = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
