"use client";

import { useActionState } from "react";
import { gerarAulaComIa } from "../actions";
import { BotaoEnviar, Campo, SeletorNivel, estiloCampo } from "../campos";

export function FormularioGeracao() {
  const [estado, acao, pendente] = useActionState(gerarAulaComIa, {});

  return (
    <form action={acao} className="flex flex-col gap-4">
      <Campo rotulo="Tema da aula">
        <input
          name="tema"
          required
          placeholder="Ex.: robô seguidor de linha com sensores de cor"
          className={estiloCampo}
        />
      </Campo>
      <div className="grid gap-4 sm:grid-cols-3">
        <Campo rotulo="Etapa de ensino">
          <SeletorNivel />
        </Campo>
        <Campo rotulo="Duração (minutos)">
          <input name="duracaoMinutos" type="number" min={10} max={600} defaultValue={50} required className={estiloCampo} />
        </Campo>
        <Campo rotulo="Plataforma / kit">
          <input name="plataforma" placeholder="LEGO SPIKE, Arduino..." className={estiloCampo} />
        </Campo>
      </div>
      <Campo rotulo="Observações (opcional)">
        <textarea
          name="observacoes"
          rows={3}
          placeholder="Ex.: turma de 30 alunos, 5 kits disponíveis"
          className={estiloCampo}
        />
      </Campo>
      {estado.erro && <p className="text-sm text-red-600">{estado.erro}</p>}
      <div>
        <BotaoEnviar pendente={pendente}>{pendente ? "Gerando aula... isso pode levar um minuto" : "Gerar aula"}</BotaoEnviar>
      </div>
    </form>
  );
}
