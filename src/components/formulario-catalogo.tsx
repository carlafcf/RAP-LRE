"use client";

import { useActionState } from "react";
import { BotaoEnviar, Campo, estiloCampo } from "./ui";

type Estado = { erro?: string; ok?: string };
type Acao = (estado: Estado, form: FormData) => Promise<Estado>;

function Mensagem({ estado }: { estado: Estado }) {
  if (estado.erro) return <p className="text-sm text-red-600">{estado.erro}</p>;
  if (estado.ok) return <p className="text-sm text-emerald-700 dark:text-emerald-400">{estado.ok}</p>;
  return null;
}

/** Formulário para criar (admin) ou propor (professor) uma disciplina. */
export function FormularioDisciplina({ acao, rotuloBotao }: { acao: Acao; rotuloBotao: string }) {
  const [estado, enviar, pendente] = useActionState(acao, {});
  return (
    <form action={enviar} className="flex flex-col gap-3">
      <Campo rotulo="Nome da disciplina" obrigatorio>
        <input name="nome" required minLength={2} placeholder="Ex.: Matemática" className={estiloCampo} />
      </Campo>
      <Mensagem estado={estado} />
      <div>
        <BotaoEnviar pendente={pendente}>{rotuloBotao}</BotaoEnviar>
      </div>
    </form>
  );
}

/** Formulário para criar (admin) ou propor (professor) um conteúdo de uma disciplina. */
export function FormularioConteudo({
  acao,
  rotuloBotao,
  disciplinas,
}: {
  acao: Acao;
  rotuloBotao: string;
  disciplinas: { id: string; nome: string }[];
}) {
  const [estado, enviar, pendente] = useActionState(acao, {});
  return (
    <form action={enviar} className="flex flex-col gap-3">
      <Campo rotulo="Disciplina" obrigatorio>
        <select name="disciplinaId" required className={estiloCampo} defaultValue="">
          <option value="" disabled>
            Escolha...
          </option>
          {disciplinas.map((d) => (
            <option key={d.id} value={d.id}>
              {d.nome}
            </option>
          ))}
        </select>
      </Campo>
      <Campo rotulo="Nome do conteúdo" obrigatorio>
        <input name="nome" required minLength={2} placeholder="Ex.: Números inteiros" className={estiloCampo} />
      </Campo>
      <Mensagem estado={estado} />
      <div>
        <BotaoEnviar pendente={pendente}>{rotuloBotao}</BotaoEnviar>
      </div>
    </form>
  );
}
