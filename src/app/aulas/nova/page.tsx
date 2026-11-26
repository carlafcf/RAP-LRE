import { FormularioAula } from "@/components/formulario-aula";
import { disciplinasAprovadas } from "@/lib/aulas";
import { usaBlob } from "@/lib/armazenamento";
import { exigirUsuario } from "@/lib/sessao";

export const metadata = { title: "Cadastrar aula · RAP-LRE" };

export default async function NovaAulaPage() {
  await exigirUsuario("/aulas/nova");
  const disciplinas = await disciplinasAprovadas();

  return (
    <section className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Cadastrar aula</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Campos marcados com <span className="text-red-600">*</span> são obrigatórios.
        </p>
      </div>
      <FormularioAula disciplinas={disciplinas} modoUpload={usaBlob ? "blob" : "local"} />
    </section>
  );
}
