"use server";

import { ErroGeracao, gerarCodigo } from "@/lib/ia";
import { logicaEmPalavras, logicaParaSalvar, normalizarLogica } from "@/lib/logica";
import { usuarioAtual } from "@/lib/sessao";

export type ResultadoCodigo = { codigo: string; observacoes: string; erro?: undefined } | { erro: string };

/** Gera o código do robô a partir da lógica do passo a passo. */
export async function gerarCodigoIa(entrada: {
  titulo: string;
  linguagem: string;
  kits: string[];
  componentesRobo: string[];
  logica: unknown;
}): Promise<ResultadoCodigo> {
  const usuario = await usuarioAtual();
  if (!usuario) return { erro: "Sua sessão expirou. Entre novamente." };
  if (!process.env.ANTHROPIC_API_KEY) return { erro: "A geração com IA não está configurada neste servidor (falta a chave da Anthropic)." };

  const logica = logicaParaSalvar(normalizarLogica(entrada.logica));
  if (!logica) return { erro: "Monte ao menos uma regra (ou descreva a lógica com suas palavras) antes de gerar o código." };
  const linguagem = String(entrada.linguagem ?? "").trim().slice(0, 100);
  if (!linguagem) return { erro: "Escolha a linguagem de programação acima antes de gerar o código." };

  const lista = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 30).map((x) => x.slice(0, 200)) : []);
  try {
    return await gerarCodigo({
      titulo: String(entrada.titulo ?? "").slice(0, 200) || "Aula de robótica",
      linguagem,
      kits: lista(entrada.kits),
      componentesRobo: lista(entrada.componentesRobo),
      regras: logica.regras.length || logica.senao.length ? logicaEmPalavras(logica) : [],
      descricao: logica.descricao,
    });
  } catch (e) {
    if (e instanceof ErroGeracao) return { erro: e.message };
    console.error(e);
    return { erro: "Não foi possível gerar o código agora. Tente de novo em instantes." };
  }
}
