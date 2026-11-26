import { FormularioAula } from "./formulario";

export const metadata = { title: "Cadastrar aula · RAP-LRE" };

export default function NovaAulaPage() {
  return (
    <section className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Cadastrar aula</h1>
        <p className="text-zinc-600 dark:text-zinc-400">Preencha os dados da aula de robótica.</p>
      </div>
      <FormularioAula />
    </section>
  );
}
