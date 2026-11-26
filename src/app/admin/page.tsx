import { db } from "@/lib/db";
import { ROTULO_PAPEL, exigirAdmin, type Papel } from "@/lib/sessao";
import { FormularioConteudo, FormularioDisciplina } from "@/components/formulario-catalogo";
import { estiloBotaoSecundario, estiloCampo } from "@/components/ui";
import {
  adicionarConteudo,
  adicionarDisciplina,
  alterarPapel,
  excluirConteudo,
  excluirDisciplina,
} from "./actions";

export const metadata = { title: "Administração · RAP-LRE" };

export default async function AdminPage() {
  const eu = await exigirAdmin("/admin");

  const [disciplinas, usuarios] = await Promise.all([
    db.disciplina.findMany({
      where: { status: "APROVADA" },
      orderBy: { nome: "asc" },
      include: {
        conteudos: { where: { status: "APROVADA" }, orderBy: { nome: "asc" } },
        _count: { select: { aulas: true } },
      },
    }),
    db.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, email: true, papel: true } }),
  ]);

  return (
    <section className="flex flex-col gap-10">
      <h1 className="text-2xl font-bold">Administração</h1>

      <div className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Disciplinas e conteúdos</h2>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
            <h3 className="mb-3 font-semibold">Nova disciplina</h3>
            <FormularioDisciplina acao={adicionarDisciplina} rotuloBotao="Cadastrar disciplina" />
          </div>
          <div className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
            <h3 className="mb-3 font-semibold">Novo conteúdo</h3>
            <FormularioConteudo acao={adicionarConteudo} rotuloBotao="Cadastrar conteúdo" disciplinas={disciplinas} />
          </div>
        </div>

        {disciplinas.length === 0 ? (
          <p className="text-sm text-zinc-500">Nenhuma disciplina cadastrada.</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {disciplinas.map((d) => (
              <li key={d.id} className="rounded-lg border border-zinc-200 p-4 text-sm dark:border-zinc-800">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-semibold">
                    {d.nome} <span className="font-normal text-zinc-500">({d._count.aulas} aulas)</span>
                  </span>
                  <form action={excluirDisciplina}>
                    <input type="hidden" name="id" value={d.id} />
                    <button className="text-xs text-red-600 underline" title="Exclui a disciplina e seus conteúdos">
                      Excluir
                    </button>
                  </form>
                </div>
                <ul className="flex flex-col gap-1">
                  {d.conteudos.map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-2 pl-3">
                      {c.nome}
                      <form action={excluirConteudo}>
                        <input type="hidden" name="id" value={c.id} />
                        <button className="text-xs text-red-600 underline">Excluir</button>
                      </form>
                    </li>
                  ))}
                  {d.conteudos.length === 0 && <li className="pl-3 text-zinc-500">Sem conteúdos</li>}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Usuários</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Moderadores validam disciplinas e conteúdos propostos. Administradores também gerenciam o catálogo e os usuários.
        </p>
        <ul className="flex flex-col divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
          {usuarios.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
              <span>
                <span className="font-semibold">{u.name}</span> <span className="text-zinc-500">{u.email}</span>
              </span>
              {u.id === eu.id ? (
                <span className="text-zinc-500">{ROTULO_PAPEL[u.papel as Papel]} (você)</span>
              ) : (
                <form action={alterarPapel} className="flex gap-2">
                  <input type="hidden" name="id" value={u.id} />
                  <select name="papel" defaultValue={u.papel} className={`${estiloCampo} w-auto`}>
                    {Object.entries(ROTULO_PAPEL).map(([valor, rotulo]) => (
                      <option key={valor} value={valor}>
                        {rotulo}
                      </option>
                    ))}
                  </select>
                  <button className={estiloBotaoSecundario}>Salvar</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
