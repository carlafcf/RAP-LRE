"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { DisciplinaComConteudos, RascunhoAula } from "@/lib/aulas";
import { salvarAula, type EstadoForm } from "@/app/(site)/aulas/actions";
import { BotaoEnviar, Campo, estiloCampo } from "./ui";
import { LinkOuArquivo, UploadImagens, type ModoUpload } from "./upload";

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <legend className="px-1 text-sm font-semibold">{titulo}</legend>
      {children}
    </fieldset>
  );
}

export function FormularioAula({
  disciplinas,
  modoUpload,
  rascunho = {},
  origemIa,
}: {
  disciplinas: DisciplinaComConteudos[];
  modoUpload: ModoUpload;
  rascunho?: RascunhoAula;
  /** Pedido feito à IA, quando o formulário vem de um rascunho gerado. */
  origemIa?: string;
}) {
  const [estado, acao, pendente] = useActionState<EstadoForm, FormData>(salvarAula, {});
  const r = rascunho;

  return (
    <form action={acao} className="flex flex-col gap-6">
      {origemIa && <input type="hidden" name="promptIa" value={origemIa} />}

      <Secao titulo="Plano de aula">
        <Campo rotulo="Título" obrigatorio>
          <input name="titulo" required minLength={3} defaultValue={r.titulo} className={estiloCampo} />
        </Campo>
        <Campo rotulo="Objetivo">
          <textarea name="objetivo" rows={3} defaultValue={r.objetivo ?? ""} className={estiloCampo} />
        </Campo>
        <Campo rotulo="Contextualização">
          <textarea name="contextualizacao" rows={4} defaultValue={r.contextualizacao ?? ""} className={estiloCampo} />
        </Campo>
        <Campo rotulo="Descrição da atividade que o robô vai realizar">
          <textarea
            name="descricaoAtividade"
            rows={8}
            defaultValue={r.descricaoAtividade ?? ""}
            className={estiloCampo}
          />
        </Campo>
      </Secao>

      <Secao titulo="Disciplinas e conteúdos relacionados">
        {disciplinas.length === 0 ? (
          <p className="text-sm text-zinc-500">Ainda não há disciplinas cadastradas.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {disciplinas.map((d) => (
              <div key={d.id} className="flex flex-col gap-1 text-sm">
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    name="disciplinaIds"
                    value={d.id}
                    defaultChecked={r.disciplinaIds?.includes(d.id)}
                  />
                  {d.nome}
                </label>
                {d.conteudos.map((c) => (
                  <label key={c.id} className="ml-6 flex items-center gap-2">
                    <input
                      type="checkbox"
                      name="conteudoIds"
                      value={c.id}
                      defaultChecked={r.conteudoIds?.includes(c.id)}
                    />
                    {c.nome}
                  </label>
                ))}
              </div>
            ))}
          </div>
        )}
        <p className="text-xs text-zinc-500">
          Não encontrou a disciplina ou o conteúdo?{" "}
          <Link href="/propostas" target="_blank" className="underline">
            Proponha um novo
          </Link>
          . Ele aparece aqui depois de validado por um moderador.
        </p>
      </Secao>

      <Secao titulo="Robô">
        <Campo rotulo="Fotos do robô" grupo>
          <UploadImagens name="fotosRobo" modo={modoUpload} />
        </Campo>
        <Campo rotulo="Manual de montagem" grupo>
          <LinkOuArquivo name="manualUrl" modo={modoUpload} accept="application/pdf,image/*" />
        </Campo>
        <Campo
          rotulo="Kit(s) ou controlador utilizado"
          dica='Um por linha. Ex.: "Raspberry Pi com Arduino", "LEGO SPIKE Prime".'
        >
          <textarea name="kits" rows={2} defaultValue={r.kits?.join("\n")} className={estiloCampo} />
        </Campo>
        <Campo rotulo="Materiais" dica="Um por linha.">
          <textarea name="materiais" rows={3} defaultValue={r.materiais?.join("\n")} className={estiloCampo} />
        </Campo>
      </Secao>

      <Secao titulo="Programação">
        <Campo rotulo="Linguagem de programação">
          <input name="linguagem" defaultValue={r.linguagem ?? ""} placeholder="Python, C++ (Arduino), blocos..." className={estiloCampo} />
        </Campo>
        <Campo rotulo="Código" grupo>
          <LinkOuArquivo name="codigoUrl" modo={modoUpload} />
        </Campo>
      </Secao>

      <Secao titulo="Realização da atividade">
        <Campo rotulo="Imagens da realização da atividade" grupo>
          <UploadImagens name="fotosAtividade" modo={modoUpload} />
        </Campo>
      </Secao>

      {estado.erro && <p className="text-sm text-red-600">{estado.erro}</p>}
      <div>
        <BotaoEnviar pendente={pendente}>{pendente ? "Salvando..." : "Salvar aula"}</BotaoEnviar>
      </div>
    </form>
  );
}
