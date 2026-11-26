import { FormularioGeracao } from "./formulario";

export const metadata = { title: "Gerar aula com IA · RAP-LRE" };

// A geração pode levar mais que o limite padrão de funções serverless.
export const maxDuration = 300;

export default function GerarAulaPage() {
  return (
    <section className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Gerar aula com IA</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Descreva a aula que você precisa. A IA cria um plano completo, que fica salvo no repositório
          marcado como “Gerada por IA” para revisão.
        </p>
      </div>
      <FormularioGeracao />
    </section>
  );
}
