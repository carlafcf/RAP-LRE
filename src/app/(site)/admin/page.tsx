import Link from "next/link";
import { db } from "@/lib/db";
import { contarDenunciasAbertas } from "@/lib/denuncias";
import { ROTULO_PAPEL, exigirAdmin, type Papel } from "@/lib/sessao";
import { FormularioConteudo, FormularioDisciplina } from "@/components/formulario-catalogo";
import { estiloBotaoSecundario, estiloCampo } from "@/components/ui";
import { blobPeloServidor, usaBlob } from "@/lib/armazenamento";
import { emailConfigurado } from "@/lib/email";
import { EnviarFotosEntrada } from "./fotos-entrada";
import {
  enviarResumoTeste,
  atualizarImagemEntrada,
  excluirImagemEntrada,
  adicionarConteudo,
  adicionarDisciplina,
  alterarPapel,
  excluirConteudo,
  excluirDisciplina,
} from "./actions";

export const metadata = { title: "Administração · RAP-LRE" };

export default async function AdminPage() {
  const eu = await exigirAdmin("/admin");

  const [disciplinas, usuarios, fotos, bloqueadas, denunciasAbertas] = await Promise.all([
    db.disciplina.findMany({
      where: { status: "APROVADA" },
      orderBy: { nome: "asc" },
      include: {
        conteudos: { where: { status: "APROVADA" }, orderBy: { nome: "asc" } },
        _count: { select: { aulas: true } },
      },
    }),
    db.user.findMany({
      where: { id: { not: "usuario-removido" } },
      orderBy: { name: "asc" },
      select: { id: true, name: true, email: true, papel: true },
    }),
    db.imagemEntrada.findMany({ orderBy: [{ ordem: "asc" }, { criadoEm: "asc" }] }),
    db.aula.findMany({
      where: { bloqueada: true },
      orderBy: { bloqueadaEm: "desc" },
      select: {
        id: true,
        titulo: true,
        motivoBloqueio: true,
        bloqueadaEm: true,
        autor: { select: { name: true } },
        _count: { select: { mensagensModeracao: { where: { tipo: "MENSAGEM" } } } },
      },
    }),
    contarDenunciasAbertas(),
  ]);

  return (
    <section className="flex flex-col gap-10">
      <h1 className="text-2xl font-bold">Administração</h1>

      <ul className="grid gap-2 text-sm sm:grid-cols-2">
        {[
          usaBlob
            ? ["✅", "Arquivos: Vercel Blob conectado (envio direto, até 50 MB)"]
            : blobPeloServidor
              ? ["✅", "Arquivos: Vercel Blob conectado (pelo servidor, até 4,5 MB por arquivo)"]
              : process.env.VERCEL
                ? ["❌", "Arquivos: Vercel Blob não conectado — conecte em Storage e faça Redeploy"]
                : ["ℹ️", "Arquivos: pasta local (desenvolvimento)"],
          emailConfigurado()
            ? ["✅", "E-mails: Resend configurado"]
            : ["⚠️", "E-mails: RESEND_API_KEY ausente (senha e resumo semanal não são enviados)"],
        ].map(([icone, texto]) => (
          <li key={texto} className="flex gap-2 rounded-xl border border-zinc-200 px-3 py-2 dark:border-zinc-800">
            <span aria-hidden="true">{icone}</span>
            {texto}
          </li>
        ))}
      </ul>

      <Link
        href="/admin/impacto"
        className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-sm font-semibold transition hover:border-indigo-400 dark:border-indigo-900 dark:bg-indigo-950/30"
      >
        <span>📊 Painel de impacto · mapa, números mensais e exportação de dados</span>
        <span aria-hidden="true">→</span>
      </Link>

      <Link
        href="/admin/denuncias"
        className="flex items-center justify-between gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-4 text-sm font-semibold transition hover:border-orange-400 dark:border-orange-900 dark:bg-orange-950/30"
      >
        <span>⚑ Denúncias {denunciasAbertas > 0 ? `· ${denunciasAbertas} aberta${denunciasAbertas > 1 ? "s" : ""}` : "· nenhuma aberta"}</span>
        <span aria-hidden="true">→</span>
      </Link>

      <div className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Aulas bloqueadas</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Para bloquear uma aula, abra a página dela e use o botão “Bloquear aula”. A conversa com o autor fica na própria página.
        </p>
        {bloqueadas.length === 0 ? (
          <p className="text-sm text-zinc-500">Nenhuma aula bloqueada.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {bloqueadas.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
                <span className="flex flex-col">
                  <a href={`/aulas/${b.id}#moderacao`} className="font-semibold hover:underline">
                    {b.titulo}
                  </a>
                  <span className="text-zinc-500">
                    {b.autor?.name ?? "Autor removido"} · bloqueada em {b.bloqueadaEm?.toLocaleDateString("pt-BR")} ·{" "}
                    {b._count.mensagensModeracao} {b._count.mensagensModeracao === 1 ? "mensagem" : "mensagens"}
                  </span>
                  {b.motivoBloqueio && <span className="text-zinc-600 dark:text-zinc-400">Motivo: {b.motivoBloqueio}</span>}
                </span>
                <a href={`/aulas/${b.id}#moderacao`} className={estiloBotaoSecundario}>
                  Abrir conversa
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>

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
        <h2 className="text-lg font-semibold">Fotos da tela de entrada</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Fotos de alunos em aulas de robótica, exibidas em sequência na tela de login. Use apenas imagens com
          autorização de uso de imagem dos alunos (e dos responsáveis, no caso de menores).
        </p>
        <div className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
          <EnviarFotosEntrada modo={usaBlob ? "blob" : "local"} />
        </div>
        {fotos.length === 0 ? (
          <p className="text-sm text-zinc-500">Nenhuma foto ainda. A tela de entrada mostra uma ilustração.</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {fotos.map((f) => (
              <li key={f.id} className="flex flex-col gap-2 rounded-lg border border-zinc-200 p-3 text-sm dark:border-zinc-800">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.url} alt={f.legenda ?? ""} className="aspect-video w-full rounded-md object-cover" />
                <form action={atualizarImagemEntrada} className="flex flex-col gap-2">
                  <input type="hidden" name="id" value={f.id} />
                  <input name="legenda" defaultValue={f.legenda ?? ""} maxLength={140} placeholder="Legenda (opcional)" className={estiloCampo} />
                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-2 text-xs text-zinc-500">
                      Ordem
                      <input name="ordem" type="number" defaultValue={f.ordem} className={`${estiloCampo} w-20`} />
                    </label>
                    <button className={`${estiloBotaoSecundario} ml-auto`}>Salvar</button>
                  </div>
                </form>
                <form action={excluirImagemEntrada}>
                  <input type="hidden" name="id" value={f.id} />
                  <button className="text-xs text-red-600 underline">Remover</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Resumo semanal por e-mail</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Enviado toda segunda às 8h (horário de Brasília) para quem não desligou a opção. Use o botão para receber o seu
          agora e ver como chega.
        </p>
        <form action={enviarResumoTeste}>
          <button className={estiloBotaoSecundario}>📬 Enviar meu resumo agora</button>
        </form>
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
