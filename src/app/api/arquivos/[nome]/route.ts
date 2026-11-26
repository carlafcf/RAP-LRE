import { readFile } from "node:fs/promises";
import path from "node:path";
import { PASTA_LOCAL } from "@/lib/armazenamento";

const TIPOS: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".pdf": "application/pdf",
  ".zip": "application/zip",
};

/** Serve arquivos salvos localmente (apenas em desenvolvimento, sem Vercel Blob). */
export async function GET(_: Request, { params }: { params: Promise<{ nome: string }> }) {
  const { nome } = await params;
  if (nome !== path.basename(nome)) return new Response("Não encontrado", { status: 404 });
  try {
    const dados = await readFile(path.join(PASTA_LOCAL, nome));
    const ext = path.extname(nome).toLowerCase();
    // Tipos não listados vão como texto puro/download, para nunca serem renderizados como HTML.
    const tipo = TIPOS[ext] ?? "text/plain; charset=utf-8";
    return new Response(dados, {
      headers: {
        "content-type": tipo,
        "x-content-type-options": "nosniff",
        ...(tipo.startsWith("image/") || tipo === "application/pdf" ? {} : { "content-disposition": "attachment" }),
      },
    });
  } catch {
    return new Response("Não encontrado", { status: 404 });
  }
}
