import Link from "next/link";

export default function NaoEncontrada() {
  return (
    <section className="mx-auto flex min-h-screen max-w-lg justify-center flex-col items-center gap-4 py-16 text-center">
      <span className="text-5xl" aria-hidden="true">🤖</span>
      <h1 className="text-2xl font-extrabold tracking-tight">Página não encontrada</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        Esta aula pode ter sido removida ou não estar disponível no momento.
      </p>
      <Link href="/aulas" className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700">
        Ver o catálogo de aulas
      </Link>
    </section>
  );
}
