import Link from "next/link";
import { db } from "@/lib/db";
import { MOTIVOS_DENUNCIA } from "@/lib/motivos-denuncia";
import { exigirAdmin } from "@/lib/sessao";
import { tempoRelativo } from "@/lib/tempo";
import { descartarDenuncias } from "@/app/(site)/aulas/denuncias";
import { estiloBotaoSecundario } from "@/components/ui";

export const metadata = { title: "Denúncias · RAP-LRE" };

export default async function DenunciasPage() {
  await exigirAdmin("/admin/denuncias");
  const [abertas, recentes] = await Promise.all([
    db.denuncia.findMany({
      where: { status: "ABERTA" },
      orderBy: { criadoEm: "asc" },
      select: {
        id: true,
        motivo: true,
        descricao: true,
        criadoEm: true,
        autor: { select: { name: true } },
        aula: { select: { id: true, titulo: true, autor: { select: { name: true } } } },
      },
    }),
    db.denuncia.findMany({
      where: { status: { not: "ABERTA" } },
      orderBy: { resolvidaEm: "desc" },
      take: 15,
      select: {
        id: true,
        status: true,
        motivo: true,
        resolvidaEm: true,
        aula: { select: { titulo: true } },
        resolvidaPor: { select: { name: true } },
      },
    }),
  ]);

  // Uma linha por aula, com todas as denúncias abertas dela.
  const porAula = new Map<string, { aula: (typeof abertas)[number]["aula"]; denuncias: typeof abertas }>();
  for (const d of abertas) {
    const g = porAula.get(d.aula.id) ?? { aula: d.aula, denuncias: [] };
    g.denuncias.push(d);
    porAula.set(d.aula.id, g);
  }
  const grupos = [...porAula.values()].sort((a, b) => b.denuncias.length - a.denuncias.length);

  return (
    <section className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <Link href="/admin" className="text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
          ← Administração
        </Link>
        <h1 className="text-3xl font-extrabold tracking-tight">Denúncias</h1>
        <p className="max-w-3xl text-zinc-600 dark:text-zinc-400">
          Se a denúncia proceder, abra a aula e use “Bloquear aula”: as denúncias dela são encerradas como procedentes e
          quem denunciou é avisado. Se não houver problema, descarte. O autor da aula não vê quem denunciou.
        </p>
      </div>

      {grupos.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
          Nenhuma denúncia aberta. 🎉
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {grupos.map(({ aula, denuncias }) => (
            <li key={aula.id} className="flex flex-col gap-3 rounded-2xl border border-orange-200 bg-orange-50/50 p-5 dark:border-orange-900 dark:bg-orange-950/20">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link href={`/aulas/${aula.id}`} className="text-lg font-bold hover:underline">
                    {aula.titulo}
                  </Link>
                  <p className="text-sm text-zinc-500">
                    por {aula.autor?.name ?? "autor removido"} · {denuncias.length} {denuncias.length === 1 ? "denúncia" : "denúncias"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Link href={`/aulas/${aula.id}`} className="rounded-xl bg-red-600 px-3.5 py-2 text-sm font-bold text-white hover:bg-red-700">
                    Abrir aula para bloquear
                  </Link>
                  <form action={descartarDenuncias}>
                    <input type="hidden" name="aulaId" value={aula.id} />
                    <button className={estiloBotaoSecundario}>Descartar</button>
                  </form>
                </div>
              </div>
              <ul className="flex flex-col gap-2">
                {denuncias.map((d) => (
                  <li key={d.id} className="rounded-xl bg-white p-3 text-sm dark:bg-zinc-900">
                    <p className="font-semibold">{MOTIVOS_DENUNCIA[d.motivo]}</p>
                    {d.descricao && <p className="whitespace-pre-wrap text-zinc-700 dark:text-zinc-300">“{d.descricao}”</p>}
                    <p className="text-xs text-zinc-500">
                      {d.autor.name} · {tempoRelativo(d.criadoEm)}
                    </p>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}

      {recentes.length > 0 && (
        <div className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">Decididas recentemente</h2>
          <ul className="flex flex-col divide-y divide-zinc-200 rounded-xl border border-zinc-200 text-sm dark:divide-zinc-800 dark:border-zinc-800">
            {recentes.map((d) => (
              <li key={d.id} className="flex flex-wrap justify-between gap-2 p-3">
                <span>
                  <strong>{d.aula.titulo}</strong> · {MOTIVOS_DENUNCIA[d.motivo]}
                </span>
                <span className="text-zinc-500">
                  {d.status === "PROCEDENTE" ? "Procedente (aula bloqueada)" : "Descartada"} por {d.resolvidaPor?.name ?? "—"}
                  {d.resolvidaEm && ` · ${tempoRelativo(d.resolvidaEm)}`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
