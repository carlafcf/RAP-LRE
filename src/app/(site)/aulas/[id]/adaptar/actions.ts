"use server";

import { db } from "@/lib/db";
import { disciplinasAprovadas, type RascunhoAula } from "@/lib/aulas";
import { ehAno, rotuloAno, resumoAnos } from "@/lib/anos-escolares";
import { ErroGeracao, gerarAdaptacao } from "@/lib/ia";
import { usuarioAtual } from "@/lib/sessao";
import { IA_ATIVA, MSG_IA_DESATIVADA } from "@/lib/recursos";

export type EstadoAdaptacaoIa = { erro?: string; rascunho?: RascunhoAula; vez?: number };

export async function adaptarComIa(_: EstadoAdaptacaoIa, form: FormData): Promise<EstadoAdaptacaoIa> {
  if (!IA_ATIVA) return { erro: MSG_IA_DESATIVADA };
  const u = await usuarioAtual();
  if (!u?.perfilCompleto) return { erro: "Entre novamente para usar a IA." };
  const original = await db.aula.findFirst({ where: { id: String(form.get("aulaId")), bloqueada: false } });
  if (!original) return { erro: "A aula original não está disponível." };

  const texto = (nome: string) => String(form.get(nome) ?? "").trim().slice(0, 300) || undefined;
  const ano = String(form.get("ano") ?? "");
  const duracao = Number(form.get("duracao"));
  const pedido = {
    kits: texto("kits"),
    linguagem: texto("linguagem"),
    anos: ehAno(ano) ? rotuloAno(ano) : undefined,
    duracaoMinutos: Number.isInteger(duracao) && duracao >= 10 && duracao <= 600 ? duracao : undefined,
    observacoes: texto("observacoes"),
  };
  if (!Object.values(pedido).some(Boolean)) return { erro: "Diga ao menos uma coisa que deve mudar na adaptação." };

  try {
    const rascunho = await gerarAdaptacao(
      {
        titulo: original.titulo,
        objetivo: original.objetivo,
        contextualizacao: original.contextualizacao,
        descricaoAtividade: original.descricaoAtividade,
        kits: original.kits,
        linguagem: original.linguagem,
        componentesRobo: original.componentesRobo,
        materiais: original.materiais,
        anos: resumoAnos(original.anosEscolares),
        duracaoMinutos: original.duracaoMinutos,
        alunosPorKit: original.alunosPorKit,
      },
      pedido,
      await disciplinasAprovadas(),
    );
    return { rascunho, vez: Date.now() };
  } catch (e) {
    if (e instanceof ErroGeracao) return { erro: e.message };
    console.error(e);
    return { erro: "Não foi possível adaptar com IA agora. Tente de novo em instantes ou adapte manualmente abaixo." };
  }
}
