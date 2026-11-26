import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

/**
 * Arquivos enviados (fotos, manuais, códigos).
 * - Com BLOB_READ_WRITE_TOKEN: o navegador envia direto para o Vercel Blob (sem limite de 4,5 MB).
 * - Sem o token (desenvolvimento local): o arquivo é salvo em ./uploads e servido por /api/arquivos.
 */
export const usaBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);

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

export async function salvarLocal(arquivo: File): Promise<string> {
  const nome = `${randomUUID()}-${nomeSeguro(arquivo.name)}`;
  await mkdir(PASTA_LOCAL, { recursive: true });
  await writeFile(path.join(PASTA_LOCAL, nome), Buffer.from(await arquivo.arrayBuffer()));
  return `/api/arquivos/${nome}`;
}
