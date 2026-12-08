"use client";

import { useActionState } from "react";
import { gerarRascunhoIa, type EstadoGeracao } from "../actions";
import { BotaoEnviar, Campo, estiloCampo } from "@/components/ui";
import { AssistenteAula } from "@/components/assistente-aula";
import type { ModoUpload } from "@/components/upload";
import type { DisciplinaComConteudos } from "@/lib/aulas";

export function GeradorAula({
  disciplinas,
  modoUpload,
  sugestoes,
  desativado = false,
}: {
  desativado?: boolean;
  disciplinas: DisciplinaComConteudos[];
  modoUpload: ModoUpload;
  sugestoes: { kits: string[]; linguagens: string[] };
}) {
  const [estado, acao, pendente] = useActionState<EstadoGeracao, FormData>(gerarRascunhoIa, {});

  return (
    <div className="flex flex-col gap-8">
      <form action={acao} className="flex flex-col gap-4">
        <fieldset disabled={desativado} className="flex flex-col gap-4 disabled:opacity-60">
        <Campo rotulo="Tema da aula" obrigatorio>
          <input name="tema" required placeholder="Ex.: robô seguidor de linha para estudar frações" className={estiloCampo} />
        </Campo>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Kit ou controlador que você usa">
            <input name="kits" placeholder="Ex.: Raspberry Pi com Arduino, LEGO SPIKE" className={estiloCampo} />
          </Campo>
          <Campo rotulo="Linguagem de programação">
            <input name="linguagem" placeholder="Ex.: Python, blocos" className={estiloCampo} />
          </Campo>
        </div>
        <Campo rotulo="Observações">
          <textarea name="observacoes" rows={3} placeholder="Ex.: turma do 7º ano, 30 alunos, 5 kits" className={estiloCampo} />
        </Campo>
        {estado.erro && <p className="text-sm text-red-600">{estado.erro}</p>}
        <div>
          <BotaoEnviar pendente={pendente}>
            {desativado ? "Gerar rascunho (em breve)" : pendente ? "Gerando rascunho... isso pode levar um minuto" : estado.rascunho ? "Gerar outro rascunho" : "Gerar rascunho"}
          </BotaoEnviar>
        </div>
        </fieldset>
      </form>

      {estado.rascunho && (
        <div className="flex flex-col gap-4">
          <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
            Rascunho gerado por IA. Passe pelas etapas para revisar o texto e adicionar fotos, vídeos, manual e código.
          </p>
          {/* key força recriar o formulário a cada novo rascunho */}
          <AssistenteAula
            key={estado.pedido + (estado.rascunho.titulo ?? "")}
            disciplinas={disciplinas}
            modoUpload={modoUpload}
            sugestoes={sugestoes}
            rascunho={estado.rascunho}
            origemIa={estado.pedido}
          />
        </div>
      )}
    </div>
  );
}
