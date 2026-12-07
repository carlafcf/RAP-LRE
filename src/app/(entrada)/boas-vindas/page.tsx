import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { disciplinasAprovadas } from "@/lib/aulas";
import { caminhoInterno, usuarioAtual } from "@/lib/sessao";
import { AssistentePerfil } from "@/components/assistente-perfil";
import { Logo } from "@/components/logo";

export const metadata = { title: "Boas-vindas · RAP-LRE" };

export default async function BoasVindasPage({ searchParams }: { searchParams: Promise<{ voltar?: string }> }) {
  const voltar = caminhoInterno((await searchParams).voltar);
  const u = await usuarioAtual();
  if (!u) redirect(`/entrar?voltar=${encodeURIComponent(voltar)}`);
  if (!u.termosAceitos) redirect(`/aceitar-termos?voltar=${encodeURIComponent(`/boas-vindas?voltar=${encodeURIComponent(voltar)}`)}`);
  // Primeiro acesso já concluído: segue direto para onde ia.
  if (u.perfilCompleto) redirect(voltar);

  const [disciplinas, dados] = await Promise.all([
    disciplinasAprovadas(),
    db.user.findUniqueOrThrow({
      where: { id: u.id },
      select: { estado: true, cidade: true, mostrarEmail: true, interesses: { select: { id: true } } },
    }),
  ]);

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[48rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-indigo-400/30 via-fuchsia-400/25 to-amber-300/25 blur-3xl" aria-hidden="true" />
      <div className="relative mx-auto flex min-h-screen max-w-3xl flex-col gap-8 px-4 py-8 sm:py-12">
        <Logo />
        <div className="rounded-[2rem] border border-[var(--borda-entrada)] bg-[var(--cartao-entrada)]/90 p-6 shadow-xl shadow-indigo-900/5 backdrop-blur sm:p-10">
          <AssistentePerfil
            modo="boas-vindas"
            nome={u.name}
            email={u.email}
            disciplinas={disciplinas}
            voltar={voltar}
            inicial={{
              estado: dados.estado ?? "",
              cidade: dados.cidade ?? "",
              interesses: dados.interesses.map((i) => i.id),
              mostrarEmail: dados.mostrarEmail,
            }}
          />
        </div>
      </div>
    </div>
  );
}
