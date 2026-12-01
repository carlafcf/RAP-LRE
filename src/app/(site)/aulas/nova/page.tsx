import { disciplinasAprovadas } from "@/lib/aulas";
import { usaBlob } from "@/lib/armazenamento";
import { exigirUsuario } from "@/lib/sessao";
import { opcoesDeBusca } from "@/lib/vitrine";
import { AssistenteAula } from "@/components/assistente-aula";

export const metadata = { title: "Nova aula · RAP-LRE" };

export default async function NovaAulaPage() {
  const u = await exigirUsuario("/aulas/nova");
  const [disciplinas, opcoes] = await Promise.all([disciplinasAprovadas(), opcoesDeBusca()]);

  return (
    <section className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight">Nova aula</h1>
        <p className="max-w-2xl text-zinc-600 dark:text-zinc-400">
          Olá, {u.name.split(" ")[0]}! Vamos montar seu plano de aula em 6 passos curtos. Só o título é obrigatório, e
          você pode pular as etapas que ainda não tiver.
        </p>
      </div>
      <AssistenteAula
        disciplinas={disciplinas}
        modoUpload={usaBlob ? "blob" : "local"}
        sugestoes={{ kits: opcoes.equipamentos, linguagens: opcoes.linguagens }}
      />
    </section>
  );
}
