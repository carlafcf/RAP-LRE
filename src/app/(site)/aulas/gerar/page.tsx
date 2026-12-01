import { disciplinasAprovadas } from "@/lib/aulas";
import { usaBlob } from "@/lib/armazenamento";
import { exigirUsuario } from "@/lib/sessao";
import { opcoesDeBusca } from "@/lib/vitrine";
import { GeradorAula } from "./formulario";

export const metadata = { title: "Gerar aula com IA · RAP-LRE" };

// A geração pode levar mais que o limite padrão de funções serverless.
export const maxDuration = 300;

export default async function GerarAulaPage() {
  await exigirUsuario("/aulas/gerar");
  const [disciplinas, opcoes] = await Promise.all([disciplinasAprovadas(), opcoesDeBusca()]);

  return (
    <section className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Gerar aula com IA</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Descreva a aula que você precisa. A IA preenche um rascunho do plano de aula para você revisar e completar
          antes de salvar.
        </p>
      </div>
      <GeradorAula
        disciplinas={disciplinas}
        modoUpload={usaBlob ? "blob" : "local"}
        sugestoes={{ kits: opcoes.equipamentos, linguagens: opcoes.linguagens }}
      />
    </section>
  );
}
