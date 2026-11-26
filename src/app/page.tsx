import Link from "next/link";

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
    texto: "Descreva o tema, a turma e o kit disponível, e receba um plano de aula completo.",
  },
];

export default function Home() {
  return (
    <section className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold">Repositório de aulas de robótica</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Um espaço para professores de robótica cadastrarem, gerarem e escolherem aulas.
        </p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-3">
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
