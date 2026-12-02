import { lerDoBlobPrivado } from "@/lib/armazenamento";

const EXIBIR_NA_TELA = /^(image\/(png|jpe?g|gif|webp|avif)|application\/pdf)$/;

/**
 * Entrega arquivos de um Vercel Blob Store privado (fotos, manuais, códigos das aulas).
 * Os nomes têm um sufixo aleatório, então o conteúdo de um endereço nunca muda: pode ficar em cache.
 */
export async function GET(_: Request, { params }: { params: Promise<{ caminho: string[] }> }) {
  const { caminho } = await params;
  const pathname = caminho.map((c) => decodeURIComponent(c)).join("/");
  // Só arquivos enviados pelo site (pasta "aulas/" do Blob).
  if (!pathname.startsWith("aulas/") || pathname.includes("..")) return new Response("Não encontrado", { status: 404 });

  try {
    const r = await lerDoBlobPrivado(pathname);
    if (!r || r.statusCode !== 200) return new Response("Não encontrado", { status: 404 });
    const tipo = r.blob.contentType || "application/octet-stream";
    const naTela = EXIBIR_NA_TELA.test(tipo);
    return new Response(r.stream, {
      headers: {
        // Tipos que não são imagem/PDF vão como download, para nunca serem abertos como página.
        "Content-Type": naTela ? tipo : "application/octet-stream",
        "Content-Disposition": naTela ? "inline" : `attachment; filename="${pathname.split("/").pop()}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (e) {
    console.error("Falha ao ler arquivo do Blob privado:", e);
    return new Response("Não foi possível carregar o arquivo", { status: 502 });
  }
}
