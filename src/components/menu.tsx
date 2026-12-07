import Link from "next/link";
import { db } from "@/lib/db";
import { ehAdmin, podeModerar, usuarioAtual } from "@/lib/sessao";
import { BotaoSair } from "./botao-sair";
import { MenuConta } from "./menu-conta";
import { contarAvisos } from "@/lib/comentarios";
import { contarDenunciasAbertas } from "@/lib/denuncias";

/** Links que dependem do usuário logado (lê a sessão, por isso fica dentro de um Suspense). */
export async function MenuUsuario() {
  const u = await usuarioAtual();
  if (!u) {
    return (
      <Link href="/entrar" className="ml-auto font-semibold">
        Entrar
      </Link>
    );
  }

  const filtroAviso = { propostoPorId: u.id, decisaoVista: false, status: { not: "PENDENTE" as const } };
  const [avisos, pendentes, comentariosNovos] = await Promise.all([
    Promise.all([db.disciplina.count({ where: filtroAviso }), db.conteudo.count({ where: filtroAviso })]),
    podeModerar(u)
      ? Promise.all([
          db.disciplina.count({ where: { status: "PENDENTE" } }),
          db.conteudo.count({ where: { status: "PENDENTE" } }),
        ])
      : Promise.resolve([0, 0]),
    contarAvisos(u.id),
  ]);
  const denuncias = ehAdmin(u) ? await contarDenunciasAbertas() : 0;
  const novosAvisos = avisos[0] + avisos[1];
  const paraModerar = pendentes[0] + pendentes[1];

  const item = "flex items-center justify-between gap-2 rounded-xl px-3 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800";

  return (
    <>
      {podeModerar(u) && (
        <Link href="/moderacao" className="flex items-center gap-1">
          Moderação
          {paraModerar > 0 && <Contador n={paraModerar} titulo="Propostas aguardando validação" />}
        </Link>
      )}
      {ehAdmin(u) && (
        <Link href="/admin" className="flex items-center gap-1">
          Administração
          {denuncias > 0 && <Contador n={denuncias} titulo="Denúncias abertas" />}
        </Link>
      )}
      <span className="ml-auto flex items-center gap-2 text-zinc-500">
        <Link
          href="/avisos"
          aria-label={comentariosNovos ? `${comentariosNovos} avisos novos` : "Avisos"}
          title="Avisos"
          className="relative rounded-full p-1.5 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M6 9a6 6 0 1 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9z" strokeLinejoin="round" />
            <path d="M10 19a2 2 0 0 0 4 0" strokeLinecap="round" />
          </svg>
          {comentariosNovos > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
              {comentariosNovos > 9 ? "9+" : comentariosNovos}
            </span>
          )}
        </Link>
        {u.perfilCompleto ? (
          <MenuConta nome={u.name} alerta={novosAvisos > 0}>
            <p className="truncate px-3 pb-2 pt-1.5 text-xs text-zinc-500">{u.email}</p>
            <Link href={`/professores/${u.id}`} role="menuitem" className={item}>
              📚 Minhas aulas
            </Link>
            <Link href="/pastas" role="menuitem" className={item}>
              📁 Minhas pastas
            </Link>
            <Link href="/seguindo" role="menuitem" className={item}>
              👥 Quem eu sigo
            </Link>
            <Link href="/propostas" role="menuitem" className={item}>
              📝 Minhas propostas
              {novosAvisos > 0 && <Contador n={novosAvisos} titulo="Propostas com decisão nova" />}
            </Link>
            <Link href="/perfil" role="menuitem" className={item}>
              👤 Meu perfil
            </Link>
            <div className="mt-1 border-t border-zinc-100 px-3 pb-1 pt-2 dark:border-zinc-800">
              <BotaoSair />
            </div>
          </MenuConta>
        ) : (
          <>
            <Link href="/boas-vindas" className="font-semibold text-indigo-600 dark:text-indigo-400">
              Complete seu perfil
            </Link>
            <BotaoSair />
          </>
        )}
      </span>
    </>
  );
}

function Contador({ n, titulo }: { n: number; titulo: string }) {
  return (
    <span title={titulo} className="rounded-full bg-indigo-600 px-1.5 text-xs font-bold text-white">
      {n}
    </span>
  );
}
