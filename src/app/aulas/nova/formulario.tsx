"use client";

import { useActionState } from "react";
import { cadastrarAula } from "../actions";
import { BotaoEnviar, Campo, SeletorNivel, estiloCampo } from "../campos";

export function FormularioAula() {
  const [estado, acao, pendente] = useActionState(cadastrarAula, {});

  return (
    <form action={acao} className="flex flex-col gap-4">
      <Campo rotulo="Título">
        <input name="titulo" required className={estiloCampo} />
      </Campo>
      <Campo rotulo="Resumo">
        <textarea name="resumo" required rows={2} className={estiloCampo} />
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
      <Campo rotulo="Objetivos (um por linha)">
        <textarea name="objetivos" rows={3} className={estiloCampo} />
      </Campo>
      <Campo rotulo="Materiais (um por linha)">
        <textarea name="materiais" rows={3} className={estiloCampo} />
      </Campo>
      <Campo rotulo="Roteiro passo a passo">
        <textarea name="roteiro" required rows={8} className={estiloCampo} />
      </Campo>
      <Campo rotulo="Avaliação">
        <textarea name="avaliacao" rows={2} className={estiloCampo} />
      </Campo>
      <Campo rotulo="Palavras-chave (separadas por vírgula)">
        <input name="palavrasChave" className={estiloCampo} />
      </Campo>
      {estado.erro && <p className="text-sm text-red-600">{estado.erro}</p>}
      <div>
        <BotaoEnviar pendente={pendente}>{pendente ? "Salvando..." : "Cadastrar aula"}</BotaoEnviar>
      </div>
    </form>
  );
}
