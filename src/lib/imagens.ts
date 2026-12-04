import { readFile } from "node:fs/promises";
import path from "node:path";
import { PASTA_LOCAL, PREFIXO_BLOB_PRIVADO, lerDoBlobPrivado } from "./armazenamento";

/**
 * Lê uma imagem enviada ao site (para embutir no PDF ou na prévia de links). Só PNG e JPEG; o resto é ignorado.
 * Só busca do armazenamento do próprio site (pasta local ou Vercel Blob), para o servidor
 * nunca acessar endereços arbitrários cadastrados por usuários.
 */
export async function carregarImagem(url: string): Promise<{ data: Buffer; format: "png" | "jpg" } | null> {
  try {
    let dados: Buffer;
    if (url.startsWith(PREFIXO_BLOB_PRIVADO)) {
      const pathname = url.slice(PREFIXO_BLOB_PRIVADO.length).split("/").map(decodeURIComponent).join("/");
      const r = await lerDoBlobPrivado(pathname);
      if (!r || r.statusCode !== 200) return null;
      dados = Buffer.from(await new Response(r.stream).arrayBuffer());
      if (dados.length > 8 * 1024 * 1024) return null;
    } else if (url.startsWith("/api/arquivos/")) {
      dados = await readFile(path.join(PASTA_LOCAL, path.basename(url)));
    } else {
      const absoluta = new URL(url);
      if (absoluta.protocol !== "https:" || !absoluta.hostname.endsWith(".blob.vercel-storage.com")) return null;
      const resp = await fetch(absoluta, { signal: AbortSignal.timeout(8000), redirect: "error" });
      if (!resp.ok) return null;
      dados = Buffer.from(await resp.arrayBuffer());
      if (dados.length > 8 * 1024 * 1024) return null;
    }
    if (dados[0] === 0x89 && dados[1] === 0x50) return { data: dados, format: "png" };
    if (dados[0] === 0xff && dados[1] === 0xd8) return { data: dados, format: "jpg" };
    return null;
  } catch {
    return null;
  }
}

