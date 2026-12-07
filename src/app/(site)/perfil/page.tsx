import { db } from "@/lib/db";
import { disciplinasAprovadas } from "@/lib/aulas";
import { exigirUsuario } from "@/lib/sessao";
import { AssistentePerfil } from "@/components/assistente-perfil";
import { OpcaoResumo } from "./resumo";
import { SeusDados } from "./seus-dados";

export const metadata = { title: "Meu perfil · RAP-LRE" };

export default async function PerfilPage({ searchParams }: { searchParams: Promise<{ salvo?: string }> }) {
  const { salvo } = await searchParams;
  const u = await exigirUsuario("/perfil");
  const [disciplinas, dados] = await Promise.all([
    disciplinasAprovadas(),
    db.user.findUniqueOrThrow({
      where: { id: u.id },
      select: { estado: true, cidade: true, resumoSemanal: true, mostrarEmail: true, interesses: { select: { id: true } }, _count: { select: { aulas: true } } },
    }),
  ]);

  return (
    <section className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Meu perfil</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          {u.name} · {u.email}
        </p>
      </div>
      {salvo && (
        <p role="status" className="rounded-xl bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
          Perfil atualizado.
        </p>
      )}
      <OpcaoResumo ativo={dados.resumoSemanal} />
      <AssistentePerfil
        modo="editar"
        nome={u.name}
        email={u.email}
        disciplinas={disciplinas}
        voltar="/perfil?salvo=1"
        inicial={{
          estado: dados.estado ?? "",
          cidade: dados.cidade ?? "",
          interesses: dados.interesses.map((i) => i.id),
          mostrarEmail: dados.mostrarEmail,
        }}
      />
      <SeusDados totalAulas={dados._count.aulas} />
    </section>
  );
}
