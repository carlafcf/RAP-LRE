import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

/**
 * Arquivos enviados (fotos, manuais, códigos). Três modos:
 * - Chave do Vercel Blob (BLOB_READ_WRITE_TOKEN, ou a mesma chave com outro prefixo): o navegador envia
 *   direto para o Blob, sem o limite de 4,5 MB das funções da Vercel.
 * - Blob conectado sem chave, só com BLOB_STORE_ID (conexão por OIDC): o arquivo passa pelo servidor,
 *   que grava no Blob (até 4,5 MB por arquivo).
 * - Nenhum dos dois, fora da Vercel (desenvolvimento): salva em ./uploads e serve por /api/arquivos.
 */

/** Chave de leitura e escrita do Blob, qualquer que seja o prefixo escolhido ao conectar o Blob ao projeto. */
export function tokenBlob(): string | undefined {
  if (process.env.BLOB_READ_WRITE_TOKEN) return process.env.BLOB_READ_WRITE_TOKEN;
  return Object.entries(process.env).find(
    ([nome, valor]) => nome.endsWith("READ_WRITE_TOKEN") && valor?.startsWith("vercel_blob_rw_"),
  )?.[1];
}

export const usaBlob = Boolean(tokenBlob());
/** Blob conectado por OIDC (sem chave): o envio passa pelo servidor. */
export const blobPeloServidor = !usaBlob && Boolean(process.env.BLOB_STORE_ID);
/** Limite das funções da Vercel para o corpo da requisição. */
export const TAMANHO_MAXIMO_SERVIDOR = 4.5 * 1024 * 1024;

export const PASTA_LOCAL = path.join(process.cwd(), "uploads");

export const TAMANHO_MAXIMO = 50 * 1024 * 1024; // 50 MB

export const TIPOS_PERMITIDOS = [
  "image/*",
  "application/pdf",
  "application/zip",
  "application/x-zip-compressed",
  "text/*",
  "application/octet-stream",
  "application/json",
];

export function tipoPermitido(tipo: string) {
  return TIPOS_PERMITIDOS.some((t) => (t.endsWith("/*") ? tipo.startsWith(t.slice(0, -1)) : tipo === t));
}

function nomeSeguro(nome: string) {
  const base = path.basename(nome).normalize("NFD").replace(/[̀-ͯ]/g, "");
  return base.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-80) || "arquivo";
}

/**
 * Blob Store privado: as fotos continuam aparecendo no site, mas são entregues por /api/arquivos/blob/…
 * (o servidor lê do Blob com a chave). Descoberto na primeira gravação e lembrado enquanto o servidor roda.
 */
let blobPrivado: boolean | undefined = process.env.BLOB_ACESSO === "private" ? true : undefined;
export const PREFIXO_BLOB_PRIVADO = "/api/arquivos/blob/";

const ehErroDeLojaPrivada = (e: unknown) => /private store|private access/i.test((e as Error)?.message ?? "");

async function gravarNoBlob(arquivo: File, acesso: "public" | "private") {
  // Por padrão a biblioteca tenta 10 vezes antes de desistir (minutos); 2 bastam e o erro aparece logo.
  process.env.VERCEL_BLOB_RETRIES ??= "2";
  const { put } = await import("@vercel/blob");
  const limite = new AbortController();
  const envio = put(`aulas/${nomeSeguro(arquivo.name)}`, arquivo, {
    access: acesso,
    addRandomSuffix: true,
    contentType: arquivo.type || undefined,
    token: tokenBlob(),
    abortSignal: limite.signal,
  });
  let relogio: ReturnType<typeof setTimeout> | undefined;
  const tempoEsgotado = new Promise<never>((_, falhar) => {
    relogio = setTimeout(() => {
      limite.abort();
      falhar(new Error("o Vercel Blob não respondeu em 25 segundos"));
    }, 25_000);
  });
  try {
    return await Promise.race([envio, tempoEsgotado]);
  } finally {
    clearTimeout(relogio);
  }
}

/** Grava no Vercel Blob pelo servidor (com a chave do Blob ou, sem ela, pela conexão OIDC). Devolve a URL para usar no site. */
export async function salvarNoBlob(arquivo: File): Promise<string> {
  if (!blobPrivado) {
    try {
      return (await gravarNoBlob(arquivo, "public")).url;
    } catch (e) {
      if (!ehErroDeLojaPrivada(e)) throw e;
      blobPrivado = true;
    }
  }
  const r = await gravarNoBlob(arquivo, "private");
  return PREFIXO_BLOB_PRIVADO + r.pathname.split("/").map(encodeURIComponent).join("/");
}

/** Lê um arquivo de um Blob Store privado (para servir no site ou embutir no PDF). */
export async function lerDoBlobPrivado(pathname: string) {
  const { get } = await import("@vercel/blob");
  return get(pathname, { access: "private", token: tokenBlob(), abortSignal: AbortSignal.timeout(20_000) });
}

export async function salvarLocal(arquivo: File): Promise<string> {
  const nome = `${randomUUID()}-${nomeSeguro(arquivo.name)}`;
  await mkdir(PASTA_LOCAL, { recursive: true });
  await writeFile(path.join(PASTA_LOCAL, nome), Buffer.from(await arquivo.arrayBuffer()));
  return `/api/arquivos/${nome}`;
}
