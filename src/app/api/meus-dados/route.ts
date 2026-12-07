import { db } from "@/lib/db";
import { usuarioAtual } from "@/lib/sessao";

/** Todos os dados do professor logado, em JSON (direito de acesso e portabilidade da LGPD). */
export async function GET() {
  const u = await usuarioAtual();
  if (!u) return new Response("Faça login para baixar seus dados.", { status: 401 });

  const dados = await db.user.findUniqueOrThrow({
    where: { id: u.id },
    select: {
      name: true,
      email: true,
      image: true,
      papel: true,
      estado: true,
      cidade: true,
      createdAt: true,
      perfilCompletoEm: true,
      termosAceitosEm: true,
      resumoSemanal: true,
      mostrarEmail: true,
      interesses: { select: { nome: true } },
      accounts: { select: { providerId: true, createdAt: true } },
      aulas: {
        select: {
          id: true, titulo: true, objetivo: true, contextualizacao: true, descricaoAtividade: true, kits: true, linguagem: true,
          componentesRobo: true, materiais: true, logica: true, codigoTexto: true, dificuldadeMontagem: true, dificuldadeProgramacao: true, baseadaEm: true, baseadaEmUrl: true, codigoIa: true, manualUrl: true, codigoUrl: true, videos: true, anosEscolares: true, duracaoMinutos: true,
          alunosPorKit: true, competicoes: true, origem: true, bloqueada: true, criadoEm: true, atualizadoEm: true,
          disciplinas: { select: { nome: true } },
          conteudos: { select: { nome: true } },
          arquivos: { select: { tipo: true, url: true, nome: true } },
        },
      },
      comentarios: { where: { removido: false }, select: { texto: true, criadoEm: true, aula: { select: { titulo: true } } } },
      curtidas: { select: { criadoEm: true, aula: { select: { titulo: true } } } },
      execucoes: {
        select: { criadoEm: true, relato: true, anoEscolar: true, duracaoReal: true, dificuldade: true, aula: { select: { titulo: true } } },
      },
      pastas: { select: { nome: true, publica: true, criadoEm: true, itens: { orderBy: { ordem: "asc" }, select: { aula: { select: { titulo: true } } } } } },
      seguindo: { select: { criadoEm: true, seguido: { select: { name: true } } } },
      seguidores: { select: { criadoEm: true, seguidor: { select: { name: true } } } },
      rascunhos: { select: { titulo: true, dados: true, criadoEm: true, atualizadoEm: true } },
      disciplinasPropostas: { select: { nome: true, status: true, criadoEm: true } },
      conteudosPropostos: { select: { nome: true, status: true, criadoEm: true } },
      denuncias: { select: { motivo: true, descricao: true, status: true, criadoEm: true, aula: { select: { titulo: true } } } },
      mensagensModeracao: { select: { texto: true, tipo: true, criadoEm: true, aula: { select: { titulo: true } } } },
    },
  });

  const corpo = JSON.stringify({ geradoEm: new Date().toISOString(), sistema: "RAP-LRE", dados }, null, 2);
  return new Response(corpo, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="meus-dados-rap-lre-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
