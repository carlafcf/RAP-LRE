"use client";

import { useActionState, useState } from "react";
import { BotaoEnviar } from "@/components/ui";
import { UploadImagens, type ArquivoEnviado, type ModoUpload } from "@/components/upload";
import { adicionarImagensEntrada } from "./actions";

/** Envio de novas fotos para a tela de entrada. */
export function EnviarFotosEntrada({ modo }: { modo: ModoUpload }) {
  const [fotos, setFotos] = useState<ArquivoEnviado[]>([]);
  const [estado, acao, pendente] = useActionState(
    async (anterior: { erro?: string; ok?: string }, form: FormData) => {
      const r = await adicionarImagensEntrada(anterior, form);
      if (r.ok) setFotos([]); // limpa a seleção depois de salvar
      return r;
    },
    {},
  );
  return (
    <form action={acao} className="flex flex-col gap-3">
      <UploadImagens name="fotos" modo={modo} valor={fotos} onChange={setFotos} />
      {estado.erro && <p className="text-sm text-red-600">{estado.erro}</p>}
      {estado.ok && <p className="text-sm text-emerald-700 dark:text-emerald-400">{estado.ok}</p>}
      <div>
        <BotaoEnviar pendente={pendente}>Adicionar à tela de entrada</BotaoEnviar>
      </div>
    </form>
  );
}
