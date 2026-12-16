import { normalizarLogica } from "@/lib/logica";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { disciplinasAprovadas } from "@/lib/aulas";
import { usaBlob } from "@/lib/armazenamento";
import { exigirUsuario } from "@/lib/sessao";
import { opcoesDeBusca } from "@/lib/vitrine";
import type { Rascunho } from "@/components/assistente-aula";
import { Adaptador } from "./adaptador";

export const metadata = { title: "Adaptar aula · RAP-LRE" };

// A adaptação com IA pode levar mais que o limite padrão de funções serverless.
export const maxDuration = 300;

export default async function AdaptarAulaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await exigirUsuario(`/aulas/${id}/adaptar`);
  const original = await db.aula.findFirst({
    where: { id, bloqueada: false },
    include: {
      autor: { select: { name: true } },
      disciplinas: { select: { id: true } },
      conteudos: { select: { id: true } },
      arquivos: { orderBy: { criadoEm: "asc" }, select: { tipo: true, url: true, nome: true } },
    },
  });
  if (!original) notFound();

  const [disciplinas, opcoes] = await Promise.all([disciplinasAprovadas(), opcoesDeBusca()]);
  // Copia o plano inteiro, com fotos e vídeos (o professor pode tirar ou trocar pelos da turma dele).
  const fotos = (tipo: "FOTO_ROBO" | "FOTO_ATIVIDADE") =>
    original.arquivos.filter((a) => a.tipo === tipo).map((a) => ({ url: a.url, nome: a.nome }));
  const dados: Rascunho = {
    titulo: `${original.titulo} (adaptação)`,
    objetivo: original.objetivo ?? "",
    contextualizacao: original.contextualizacao ?? "",
    disciplinaIds: original.disciplinas.map((d) => d.id),
    conteudoIds: original.conteudos.map((c) => c.id),
    fotosRobo: fotos("FOTO_ROBO"),
    kits: original.kits,
    componentesRobo: original.componentesRobo,
    // A lógica e o código são copiados com crédito; o professor ajusta ao robô dele.
    logica: normalizarLogica(original.logica),
    codigoTexto: original.codigoTexto ?? "",
    codigoIa: original.codigoIa,
    materiais: original.materiais,
    manual: { url: original.manualUrl ?? "" },
    linguagem: original.linguagem ?? "",
    codigo: { url: original.codigoUrl ?? "" },
    descricaoAtividade: original.descricaoAtividade ?? "",
    fotosAtividade: fotos("FOTO_ATIVIDADE"),
    anosEscolares: original.anosEscolares,
    duracaoMinutos: original.duracaoMinutos ? String(original.duracaoMinutos) : "",
    alunosPorKit: original.alunosPorKit ? String(original.alunosPorKit) : "",
    competicoes: original.competicoes,
    videos: original.videos,
    dificuldadeMontagem: original.dificuldadeMontagem ?? "",
    dificuldadeProgramacao: original.dificuldadeProgramacao ?? "",
    // O crédito da adaptação é a própria aula original (guardado à parte).
    baseadaEm: "",
    baseadaEmUrl: "",
  };

  return (
    <section className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <Link href={`/aulas/${id}`} className="text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
          ← Voltar para a aula original
        </Link>
        <h1 className="text-3xl font-extrabold tracking-tight">Adaptar aula</h1>
        <div className="max-w-3xl rounded-2xl bg-violet-50 p-4 text-sm text-violet-950 dark:bg-violet-950/40 dark:text-violet-100">
          <p>
            🔁 Você está criando uma adaptação de <strong>{original.titulo}</strong>
            {original.autor && <>, de <strong>{original.autor.name}</strong></>}. O plano foi copiado para você ajustar à
            sua realidade (turma, kit, tempo). As fotos e os vídeos também vêm junto; você pode manter, remover ou acrescentar os da sua turma.
          </p>
          <p className="mt-1">A nova aula vai mostrar que é uma adaptação, com link para a original.</p>
        </div>
      </div>
      <Adaptador
        origemId={original.id}
        dadosIniciais={dados}
        midiaHerdada={[...original.arquivos.map((a) => a.url), ...original.videos]}
        disciplinas={disciplinas}
        modoUpload={usaBlob ? "blob" : "local"}
        sugestoes={{ kits: opcoes.equipamentos, linguagens: opcoes.linguagens }}
      />
    </section>
  );
}
