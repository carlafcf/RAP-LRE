import Link from "next/link";
import { notFound } from "next/navigation";
import { disciplinasAprovadas } from "@/lib/aulas";
import { usaBlob } from "@/lib/armazenamento";
import { exigirUsuario } from "@/lib/sessao";
import { opcoesDeBusca } from "@/lib/vitrine";
import { rascunhoDoUsuario, rascunhosDoUsuario } from "@/lib/rascunhos";
import { AssistenteAula } from "@/components/assistente-aula";
import { ListaRascunhos } from "@/components/lista-rascunhos";

// A geração de código com IA pode levar mais que o limite padrão de funções serverless.
export const maxDuration = 300;

export const metadata = { title: "Nova aula · RAP-LRE" };

export default async function NovaAulaPage({ searchParams }: { searchParams: Promise<{ rascunho?: string }> }) {
  const { rascunho: rascunhoId } = await searchParams;
  const u = await exigirUsuario(rascunhoId ? `/aulas/nova?rascunho=${rascunhoId}` : "/aulas/nova");
  const [disciplinas, opcoes, rascunho, rascunhos] = await Promise.all([
    disciplinasAprovadas(),
    opcoesDeBusca(),
    rascunhoId ? rascunhoDoUsuario(rascunhoId, u.id) : null,
    rascunhoId ? [] : rascunhosDoUsuario(u.id),
  ]);
  if (rascunhoId && !rascunho) notFound();

  return (
    <section className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight">{rascunho ? "Continuar rascunho" : "Nova aula"}</h1>
        {rascunho ? (
          <p className="max-w-2xl text-zinc-600 dark:text-zinc-400">
            Continue de onde parou. Salve o rascunho de novo quando quiser, ou publique na última etapa.{" "}
            <Link href="/aulas/nova" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
              Começar uma aula nova
            </Link>
          </p>
        ) : (
          <p className="max-w-2xl text-zinc-600 dark:text-zinc-400">
            Olá, {u.name.split(" ")[0]}! Vamos montar seu plano de aula em 6 passos curtos. Só o título é obrigatório, e
            você pode pular as etapas que ainda não tiver.
          </p>
        )}
        {rascunho?.adaptadaDeId && (
          <p className="max-w-3xl rounded-2xl bg-violet-50 p-4 text-sm text-violet-950 dark:bg-violet-950/40 dark:text-violet-100">
            {rascunho.original ? (
              <>
                🔁 Adaptação de <strong>{rascunho.original.titulo}</strong>
                {rascunho.original.autor && <>, de <strong>{rascunho.original.autor.name}</strong></>}. Ao publicar, a aula
                vai mostrar o link para a original.
              </>
            ) : (
              <>⚠️ A aula original desta adaptação não está mais disponível, então não será possível publicá-la como adaptação.</>
            )}
          </p>
        )}
      </div>
      <ListaRascunhos rascunhos={rascunhos} />
      <AssistenteAula
        key={rascunho?.id ?? "nova"}
        disciplinas={disciplinas}
        modoUpload={usaBlob ? "blob" : "local"}
        sugestoes={{ kits: opcoes.equipamentos, linguagens: opcoes.linguagens }}
        continuar={rascunho ? { id: rascunho.id, dados: rascunho.dados } : undefined}
        origemIa={rascunho?.promptIa ?? undefined}
        adaptacao={rascunho?.adaptadaDeId ? { origemId: rascunho.adaptadaDeId, dados: rascunho.dados } : undefined}
        midiaHerdada={rascunho?.midiaHerdada}
      />
    </section>
  );
}
