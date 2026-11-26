import Link from "next/link";

export default function SemPermissaoPage() {
  return (
    <section className="flex flex-col gap-3">
      <h1 className="text-2xl font-bold">Acesso restrito</h1>
      <p className="text-zinc-600 dark:text-zinc-400">Você não tem permissão para acessar esta página.</p>
      <Link href="/" className="underline">Voltar ao início</Link>
    </section>
  );
}
