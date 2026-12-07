import { logicaParaSalvar, normalizarLogica } from "@/lib/logica";
import { db } from "@/lib/db";
import { podeVerAula } from "@/lib/moderacao";
import { gerarPdfAula } from "@/lib/pdf-aula";
import { usuarioAtual } from "@/lib/sessao";
import { resumoAnos } from "@/lib/anos-escolares";
import { nomeCompeticao } from "@/lib/competicoes";
import { rotuloNivel } from "@/lib/dificuldade";

/** Baixa o plano de aula em PDF. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const aula = await db.aula.findUnique({
    where: { id },
    include: {
      autor: { select: { name: true } },
      disciplinas: { select: { nome: true }, orderBy: { nome: "asc" } },
      conteudos: { select: { nome: true, disciplina: { select: { nome: true } } }, orderBy: { nome: "asc" } },
      arquivos: { orderBy: { criadoEm: "asc" }, select: { tipo: true, url: true } },
    },
  });
  if (!aula || !podeVerAula(aula, await usuarioAtual())) return new Response("Aula não encontrada", { status: 404 });

  const origem = new URL(request.url).origin;
  const pdf = await gerarPdfAula({
    titulo: aula.titulo,
    autor: aula.autor?.name ?? null,
    adaptadaDe: aula.adaptadaDeTitulo ? `${aula.adaptadaDeTitulo}${aula.adaptadaDeAutor ? `, de ${aula.adaptadaDeAutor}` : ""}` : null,
    baseadaEm: [aula.baseadaEm, aula.baseadaEmUrl].filter(Boolean).join(" · ") || null,
    dificuldade:
      [
        aula.dificuldadeMontagem && `montagem ${rotuloNivel(aula.dificuldadeMontagem).toLowerCase()}`,
        aula.dificuldadeProgramacao && `programação ${rotuloNivel(aula.dificuldadeProgramacao).toLowerCase()}`,
      ]
        .filter(Boolean)
        .join(" · ") || null,
    disciplinas: aula.disciplinas.map((d) => d.nome),
    conteudos: aula.conteudos.map((c) => `${c.disciplina.nome}: ${c.nome}`),
    objetivo: aula.objetivo,
    contextualizacao: aula.contextualizacao,
    descricaoAtividade: aula.descricaoAtividade,
    kits: aula.kits,
    linguagem: aula.linguagem,
    publico:
      [resumoAnos(aula.anosEscolares), aula.duracaoMinutos && `${aula.duracaoMinutos} min`, aula.alunosPorKit && `${aula.alunosPorKit} alunos por kit`]
        .filter(Boolean)
        .join(" · ") || null,
    competicoes: aula.competicoes.map(nomeCompeticao),
    componentesRobo: aula.componentesRobo,
    materiais: aula.materiais,
    manualUrl: aula.manualUrl,
    codigoUrl: aula.codigoUrl,
    logica: (() => {
      const l = logicaParaSalvar(normalizarLogica(aula.logica));
      return l ? [l.descricao] : [];
    })(),
    codigoTexto: aula.codigoTexto,
    codigoIa: aula.codigoIa,
    videos: aula.videos,
    fotosRobo: aula.arquivos.filter((a) => a.tipo === "FOTO_ROBO").map((a) => a.url),
    fotosAtividade: aula.arquivos.filter((a) => a.tipo === "FOTO_ATIVIDADE").map((a) => a.url),
    url: `${origem}/aulas/${aula.id}`,
    origem,
  });

  const nome =
    aula.titulo
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase()
      .slice(0, 60) || "plano-de-aula";
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${nome}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
