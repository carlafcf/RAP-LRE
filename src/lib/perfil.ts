import { readFile } from "node:fs/promises";
import path from "node:path";
import { ehUF } from "./estados";

/** Confere se a cidade existe na UF, usando a mesma lista do IBGE que o navegador usa. */
export async function cidadeValida(uf: string, cidade: string) {
  if (!ehUF(uf)) return false;
  const arquivo = path.join(process.cwd(), "public", "municipios", `${uf}.json`);
  const cidades: string[] = JSON.parse(await readFile(arquivo, "utf8"));
  return cidades.includes(cidade);
}
