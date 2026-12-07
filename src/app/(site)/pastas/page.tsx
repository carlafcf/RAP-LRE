import Link from "next/link";
import { db } from "@/lib/db";
import { garantirPastaPadrao } from "@/lib/pastas";
import { exigirUsuario } from "@/lib/sessao";
import { NovaPasta } from "./formularios";

export const metadata = { title: "Minhas pastas · RAP-LRE" };

const GRADIENTES = [
  "from-indigo-500 to-fuchsia-500",
  "from-amber-400 to-rose-500",
  "from-emerald-400 to-sky-600",
  "from-sky-500 to-violet-600",
];

export default async function PastasPage() {
  const u = await exigirUsuario("/pastas");
  await garantirPastaPadrao(u.id);
  const pastas = await db.pasta.findMany({
    where: { usuarioId: u.id },
    orderBy: { criadoEm: "asc" },
    select: {
      id: true,
      nome: true,
      publica: true,
      _count: { select: { itens: true } },
      // Capa: fotos das aulas mais recentes da pasta (só aulas visíveis).
      itens: {
        where: { aula: { bloqueada: false } },
        orderBy: { criadoEm: "desc" },
        take: 4,
        select: {
          aula: { select: { id: true, arquivos: { where: { tipo: "FOTO_ROBO" }, take: 1, select: { url: true } } } },
        },
      },
    },
  });

  return (
    <section className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight">Minhas pastas</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Organize as aulas que você quer usar. Para salvar, use o botão 🔖 em qualquer aula. Pastas públicas aparecem no seu
          perfil e podem ser compartilhadas por link.
        </p>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-zinc-50/60 p-4 sm:p-5 dark:border-zinc-800 dark:bg-zinc-900/40">
        <NovaPasta />
      </div>

      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {pastas.map((p, i) => (
          <li key={p.id}>
            <Link
              href={`/pastas/${p.id}`}
              className="group flex h-full flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-900/10 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="grid aspect-[16/9] grid-cols-2 grid-rows-2 gap-0.5 bg-zinc-100 dark:bg-zinc-800">
                {[0, 1, 2, 3].map((k) => {
                  const foto = p.itens[k]?.aula.arquivos[0]?.url;
                  const temAula = Boolean(p.itens[k]);
                  return foto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={k} src={foto} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div
                      key={k}
                      className={temAula ? `bg-gradient-to-br ${GRADIENTES[(i + k) % GRADIENTES.length]}` : "bg-zinc-100 dark:bg-zinc-800"}
                    />
                  );
                })}
              </div>
              <div className="flex items-center justify-between gap-2 p-4">
                <span className="flex items-center gap-2 font-bold group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                  <span aria-hidden="true">📁</span>
                  {p.nome}
                </span>
                <span className="flex items-center gap-2 text-sm text-zinc-500">
                  <span title={p.publica ? "Pública: aparece no seu perfil" : "Privada: só você vê"}>
                    {p.publica ? "🌐 Pública" : "🔒 Privada"}
                  </span>
                  · {p._count.itens} {p._count.itens === 1 ? "aula" : "aulas"}
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
