import { notFound } from "next/navigation";
import { db } from "@/lib/db";

export default async function AulaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const aula = await db.aula.findUnique({
    where: { id },
    include: {
      autor: { select: { name: true } },
      disciplinas: { select: { id: true, nome: true }, orderBy: { nome: "asc" } },
      conteudos: { select: { id: true, nome: true, disciplina: { select: { nome: true } } }, orderBy: { nome: "asc" } },
      arquivos: { orderBy: { criadoEm: "asc" } },
    },
  });
  if (!aula) notFound();

  const fotosRobo = aula.arquivos.filter((a) => a.tipo === "FOTO_ROBO");
  const fotosAtividade = aula.arquivos.filter((a) => a.tipo === "FOTO_ATIVIDADE");

  return (
    <article className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold">{aula.titulo}</h1>
        {aula.autor && <p className="text-sm text-zinc-500">Por {aula.autor.name}</p>}
        <div className="flex flex-wrap gap-2">
          {aula.disciplinas.map((d) => (
            <span key={d.id} className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200">
              {d.nome}
            </span>
          ))}
          {aula.conteudos.map((c) => (
            <span key={c.id} className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
              {c.disciplina.nome}: {c.nome}
            </span>
          ))}
        </div>
        {aula.origem === "IA" && (
          <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
            Plano de aula criado com ajuda de IA e revisado pelo professor.
          </p>
        )}
      </header>

      <Texto titulo="Objetivo" texto={aula.objetivo} />
      <Texto titulo="Contextualização" texto={aula.contextualizacao} />
      <Texto titulo="Descrição da atividade" texto={aula.descricaoAtividade} />

      <Galeria titulo="Fotos do robô" imagens={fotosRobo} />

      <dl className="grid gap-4 sm:grid-cols-2">
        <Item titulo="Kit(s) ou controlador">{aula.kits.length > 0 && aula.kits.join(", ")}</Item>
        <Item titulo="Linguagem de programação">{aula.linguagem}</Item>
        <Item titulo="Manual de montagem">{aula.manualUrl && <LinkExterno url={aula.manualUrl} texto="Abrir manual" />}</Item>
        <Item titulo="Código">{aula.codigoUrl && <LinkExterno url={aula.codigoUrl} texto="Abrir código" />}</Item>
      </dl>

      {aula.materiais.length > 0 && (
        <section>
          <h2 className="mb-2 text-lg font-semibold">Materiais</h2>
          <ul className="list-disc pl-5">
            {aula.materiais.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </section>
      )}

      <Galeria titulo="Realização da atividade" imagens={fotosAtividade} />
    </article>
  );
}

function Texto({ titulo, texto }: { titulo: string; texto: string | null }) {
  if (!texto) return null;
  return (
    <section>
      <h2 className="mb-2 text-lg font-semibold">{titulo}</h2>
      <div className="whitespace-pre-wrap leading-relaxed">{texto}</div>
    </section>
  );
}

function Item({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm font-semibold">{titulo}</dt>
      <dd className="text-zinc-700 dark:text-zinc-300">{children || <span className="text-zinc-400">Não informado</span>}</dd>
    </div>
  );
}

function LinkExterno({ url, texto }: { url: string; texto: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="text-indigo-600 underline dark:text-indigo-400">
      {texto}
    </a>
  );
}

function Galeria({ titulo, imagens }: { titulo: string; imagens: { id: string; url: string; nome: string }[] }) {
  if (imagens.length === 0) return null;
  return (
    <section>
      <h2 className="mb-2 text-lg font-semibold">{titulo}</h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {imagens.map((img) => (
          <li key={img.id}>
            <a href={img.url} target="_blank" rel="noopener noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt={img.nome} className="aspect-square w-full rounded-lg border border-zinc-200 object-cover dark:border-zinc-800" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
