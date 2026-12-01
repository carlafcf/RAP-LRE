import Link from "next/link";
import { db } from "@/lib/db";
import { ehAdmin, podeModerar, usuarioAtual } from "@/lib/sessao";
import { BotaoSair } from "./botao-sair";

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
  const [avisos, pendentes] = await Promise.all([
    Promise.all([db.disciplina.count({ where: filtroAviso }), db.conteudo.count({ where: filtroAviso })]),
    podeModerar(u)
      ? Promise.all([
          db.disciplina.count({ where: { status: "PENDENTE" } }),
          db.conteudo.count({ where: { status: "PENDENTE" } }),
        ])
      : Promise.resolve([0, 0]),
  ]);
  const novosAvisos = avisos[0] + avisos[1];
  const paraModerar = pendentes[0] + pendentes[1];

  return (
    <>
      <Link href="/propostas" className="flex items-center gap-1">
        Minhas propostas
        {novosAvisos > 0 && <Contador n={novosAvisos} titulo="Propostas com decisão nova" />}
      </Link>
      {podeModerar(u) && (
        <Link href="/moderacao" className="flex items-center gap-1">
          Moderação
          {paraModerar > 0 && <Contador n={paraModerar} titulo="Propostas aguardando validação" />}
        </Link>
      )}
      {ehAdmin(u) && <Link href="/admin">Administração</Link>}
      <span className="ml-auto flex items-center gap-3 text-zinc-500">
        {u.perfilCompleto ? (
          <Link href="/perfil" className="hover:text-zinc-900 dark:hover:text-zinc-100" title="Meu perfil">
            {u.name}
          </Link>
        ) : (
          <Link href="/boas-vindas" className="font-semibold text-indigo-600 dark:text-indigo-400">
            Complete seu perfil
          </Link>
        )}
        <BotaoSair />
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
