import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { usuarioAtual } from "@/lib/sessao";

async function alterarResumo(form: FormData) {
  "use server";
  const u = await usuarioAtual();
  if (!u) return;
  await db.user.update({ where: { id: u.id }, data: { resumoSemanal: form.get("resumo") === "sim" } });
  revalidatePath("/perfil");
}

/** Liga/desliga o resumo semanal por e-mail. */
export function OpcaoResumo({ ativo }: { ativo: boolean }) {
  return (
    <form action={alterarResumo} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
      <input type="hidden" name="resumo" value={ativo ? "nao" : "sim"} />
      <div>
        <p className="font-semibold">📬 Resumo semanal por e-mail</p>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {ativo
            ? "Ligado: toda segunda você recebe aulas que valem a pena ver e seus avisos novos."
            : "Desligado: você não recebe o resumo semanal."}
        </p>
      </div>
      <button className="rounded-xl border border-zinc-300 px-4 py-2 text-sm font-semibold hover:border-indigo-400 dark:border-zinc-700">
        {ativo ? "Desligar" : "Ligar"}
      </button>
    </form>
  );
}
