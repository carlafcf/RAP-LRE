import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";
import { db } from "./db";

export type Papel = "ADMIN" | "MODERADOR" | "PROFESSOR";

export const ROTULO_PAPEL: Record<Papel, string> = {
  ADMIN: "Administrador",
  MODERADOR: "Moderador",
  PROFESSOR: "Professor",
};

export type Usuario = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  papel: Papel;
  /** Já informou estado, cidade e interesses no primeiro acesso. */
  perfilCompleto: boolean;
};

/** Usuário logado, ou null. Lê o papel e o perfil do banco (podem mudar durante a sessão). */
export async function usuarioAtual(): Promise<Usuario | null> {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) return null;
  const u = await db.user.findUnique({
    where: { id: sessao.user.id },
    select: { id: true, name: true, email: true, image: true, papel: true, perfilCompletoEm: true },
  });
  if (!u) return null;
  return { ...u, papel: u.papel as Papel, perfilCompleto: Boolean(u.perfilCompletoEm) };
}

/** Caminho interno seguro para voltar depois do login (evita redirecionar para outros sites). */
export function caminhoInterno(voltar: string | undefined | null, padrao = "/") {
  return voltar?.startsWith("/") && !voltar.startsWith("//") && !voltar.startsWith("/\\") ? voltar : padrao;
}

/**
 * Exige login e o primeiro acesso concluído.
 * Sem sessão: vai para a tela de entrada. Sem perfil: vai para as boas-vindas.
 */
export async function exigirUsuario(voltarPara = "/"): Promise<Usuario> {
  const u = await usuarioAtual();
  const voltar = encodeURIComponent(voltarPara);
  if (!u) redirect(`/entrar?voltar=${voltar}`);
  if (!u.perfilCompleto) redirect(`/boas-vindas?voltar=${voltar}`);
  return u;
}

export const podeModerar = (u: Usuario | null) => u?.papel === "ADMIN" || u?.papel === "MODERADOR";
export const ehAdmin = (u: Usuario | null) => u?.papel === "ADMIN";

export async function exigirModerador(voltarPara: string) {
  const u = await exigirUsuario(voltarPara);
  if (!podeModerar(u)) redirect("/sem-permissao");
  return u;
}

export async function exigirAdmin(voltarPara: string) {
  const u = await exigirUsuario(voltarPara);
  if (!ehAdmin(u)) redirect("/sem-permissao");
  return u;
}
