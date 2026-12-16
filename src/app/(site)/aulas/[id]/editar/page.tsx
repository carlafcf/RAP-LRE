import { normalizarLogica } from "@/lib/logica";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { disciplinasAprovadas, midiaDaAula } from "@/lib/aulas";
import { usaBlob } from "@/lib/armazenamento";
import { exigirUsuario } from "@/lib/sessao";
import { opcoesDeBusca } from "@/lib/vitrine";
import { AssistenteAula, type Rascunho } from "@/components/assistente-aula";

// A geração de código com IA pode levar mais que o limite padrão de funções serverless.
export const maxDuration = 300;

export const metadata = { title: "Editar aula · RAP-LRE" };

/** Link de arquivo enviado pelo sistema (e não um link externo colado pelo professor). */
function comoArquivo(url: string | null): { url: string; nome?: string } {
  if (!url) return { url: "" };
  const enviado = url.startsWith("/api/arquivos/") || /\.blob\.vercel-storage\.com\//.test(url);
  if (!enviado) return { url };
  const ultimo = decodeURIComponent(url.split("/").pop() ?? "arquivo");
  // Arquivos locais têm um identificador antes do nome: "<uuid>-nome.pdf".
  return { url, nome: ultimo.replace(/^[0-9a-f-]{36}-/, "") };
}

export default async function EditarAulaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await exigirUsuario(`/aulas/${id}/editar`);
  const aula = await db.aula.findUnique({
    where: { id },
    include: {
      disciplinas: { select: { id: true } },
      conteudos: { select: { id: true } },
      arquivos: { orderBy: { criadoEm: "asc" } },
    },
  });
  if (!aula) notFound();
  if (aula.autorId !== u.id) redirect(`/aulas/${id}`);

  const [disciplinas, opcoes, midiaHerdada] = await Promise.all([
    disciplinasAprovadas(),
    opcoesDeBusca(),
    aula.adaptadaDeId ? midiaDaAula(aula.adaptadaDeId) : [],
  ]);
  const dados: Rascunho = {
    titulo: aula.titulo,
    objetivo: aula.objetivo ?? "",
    contextualizacao: aula.contextualizacao ?? "",
    disciplinaIds: aula.disciplinas.map((d) => d.id),
    conteudoIds: aula.conteudos.map((c) => c.id),
    fotosRobo: aula.arquivos.filter((a) => a.tipo === "FOTO_ROBO").map((a) => ({ url: a.url, nome: a.nome })),
    kits: aula.kits,
    componentesRobo: aula.componentesRobo,
    logica: normalizarLogica(aula.logica),
    codigoTexto: aula.codigoTexto ?? "",
    codigoIa: aula.codigoIa,
    materiais: aula.materiais,
    manual: comoArquivo(aula.manualUrl),
    linguagem: aula.linguagem ?? "",
    codigo: comoArquivo(aula.codigoUrl),
    descricaoAtividade: aula.descricaoAtividade ?? "",
    fotosAtividade: aula.arquivos.filter((a) => a.tipo === "FOTO_ATIVIDADE").map((a) => ({ url: a.url, nome: a.nome })),
    anosEscolares: aula.anosEscolares,
    duracaoMinutos: aula.duracaoMinutos ? String(aula.duracaoMinutos) : "",
    alunosPorKit: aula.alunosPorKit ? String(aula.alunosPorKit) : "",
    competicoes: aula.competicoes,
    videos: aula.videos,
    dificuldadeMontagem: aula.dificuldadeMontagem ?? "",
    dificuldadeProgramacao: aula.dificuldadeProgramacao ?? "",
    baseadaEm: aula.baseadaEm ?? "",
    baseadaEmUrl: aula.baseadaEmUrl ?? "",
  };

  return (
    <section className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <Link href={`/aulas/${id}`} className="text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
          ← Voltar para a aula
        </Link>
        <h1 className="text-3xl font-extrabold tracking-tight">Editar aula</h1>
        <p className="max-w-2xl text-zinc-600 dark:text-zinc-400">
          Navegue pelas etapas para alterar o que precisar e salve na última etapa.
        </p>
        {aula.bloqueada && (
          <p className="max-w-2xl rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 dark:bg-red-950/50 dark:text-red-200">
            Esta aula está bloqueada. Depois de corrigir, avise a administração na conversa da aula.
          </p>
        )}
      </div>
      <AssistenteAula
        disciplinas={disciplinas}
        modoUpload={usaBlob ? "blob" : "local"}
        sugestoes={{ kits: opcoes.equipamentos, linguagens: opcoes.linguagens }}
        edicao={{ aulaId: aula.id, dados }}
        midiaHerdada={midiaHerdada}
      />
    </section>
  );
}
