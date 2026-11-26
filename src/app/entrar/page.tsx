import { googleHabilitado } from "@/lib/auth";
import { FormularioEntrar } from "./formulario";

export const metadata = { title: "Entrar · RAP-LRE" };

export default async function EntrarPage({ searchParams }: { searchParams: Promise<{ voltar?: string }> }) {
  const { voltar } = await searchParams;
  // Só aceita caminhos internos, para não redirecionar para outros sites.
  const destino = voltar?.startsWith("/") && !voltar.startsWith("//") ? voltar : "/";

  return (
    <section className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Entrar</h1>
        <p className="text-zinc-600 dark:text-zinc-400">Acesse sua conta para cadastrar aulas e propor disciplinas.</p>
      </div>
      <FormularioEntrar google={googleHabilitado} voltar={destino} />
    </section>
  );
}
