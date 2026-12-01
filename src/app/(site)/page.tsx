import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { usuarioAtual } from "@/lib/sessao";

const acoes = [
  {
    href: "/aulas",
    titulo: "Escolher aulas",
    texto: "Navegue pelo catálogo e encontre aulas de robótica para ministrar na sua escola.",
  },
  {
    href: "/aulas/nova",
    titulo: "Cadastrar aula",
    texto: "Compartilhe uma aula que você já criou com outros professores.",
  },
  {
    href: "/aulas/gerar",
    titulo: "Gerar aula com IA",
    texto: "Descreva o tema e o kit que você usa, e receba um rascunho de plano de aula para revisar.",
  },
  {
    href: "/propostas",
    titulo: "Propor disciplina ou conteúdo",
    texto: "Sugira disciplinas e conteúdos que ainda não existem. Um moderador valida a proposta.",
  },
];

export default function Home() {
  return (
    <section className="flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold">Repositório de aulas de robótica</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Um espaço para professores de robótica cadastrarem, gerarem e escolherem aulas.
        </p>
      </div>

      <Suspense>
        <ParaVoce />
      </Suspense>

      <ul className="grid gap-4 sm:grid-cols-2">
        {acoes.map((a) => (
          <li key={a.href}>
            <Link
              href={a.href}
              className="flex h-full flex-col gap-2 rounded-lg border border-zinc-200 p-5 hover:border-indigo-400 dark:border-zinc-800"
            >
              <span className="font-semibold">{a.titulo}</span>
              <span className="text-sm text-zinc-600 dark:text-zinc-400">{a.texto}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Aulas recentes ligadas às disciplinas de interesse do professor logado. */
async function ParaVoce() {
  const u = await usuarioAtual();
  if (!u) return null;
  const { interesses } = await db.user.findUniqueOrThrow({
    where: { id: u.id },
    select: { interesses: { select: { id: true, nome: true }, orderBy: { nome: "asc" } } },
  });
  if (interesses.length === 0) return null;

  const ids = interesses.map((i) => i.id);
  const aulas = await db.aula.findMany({
    where: {
      OR: [{ disciplinas: { some: { id: { in: ids } } } }, { conteudos: { some: { disciplinaId: { in: ids } } } }],
    },
    include: {
      disciplinas: { select: { nome: true }, orderBy: { nome: "asc" } },
      arquivos: { where: { tipo: "FOTO_ROBO" }, take: 1, orderBy: { criadoEm: "asc" } },
    },
    orderBy: { criadoEm: "desc" },
    take: 6,
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold">Para você</h2>
        <p className="text-sm text-zinc-500">
          Com base nos seus interesses: {interesses.map((i) => i.nome).join(", ")} ·{" "}
          <Link href="/perfil" className="underline">
            alterar
          </Link>
        </p>
      </div>
      {aulas.length === 0 ? (
        <p className="text-sm text-zinc-500">Ainda não há aulas dessas disciplinas. Que tal cadastrar a primeira?</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {aulas.map((a) => (
            <li key={a.id}>
              <Link
                href={`/aulas/${a.id}`}
                className="flex h-full flex-col overflow-hidden rounded-lg border border-zinc-200 hover:border-indigo-400 dark:border-zinc-800"
              >
                {a.arquivos[0] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.arquivos[0].url} alt="" className="aspect-video w-full object-cover" />
                )}
                <span className="flex flex-1 flex-col gap-2 p-4">
                  <span className="font-semibold">{a.titulo}</span>
                  <span className="mt-auto text-xs text-zinc-500">{a.disciplinas.map((d) => d.nome).join(" · ")}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
