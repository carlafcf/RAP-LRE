import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

export type Papel = "ADMIN" | "MODERADOR" | "PROFESSOR";

export const ROTULO_PAPEL: Record<Papel, string> = {
  ADMIN: "Administrador",
  MODERADOR: "Moderador",
  PROFESSOR: "Professor",
};

export type Usuario = { id: string; name: string; email: string; papel: Papel };

/** Usuário logado, ou null. */
export async function usuarioAtual(): Promise<Usuario | null> {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) return null;
  const { id, name, email } = sessao.user;
  const papel = (sessao.user as { papel?: string }).papel as Papel | undefined;
  return { id, name, email, papel: papel ?? "PROFESSOR" };
}

/** Exige login; redireciona para a tela de entrada se não houver sessão. */
export async function exigirUsuario(voltarPara = "/"): Promise<Usuario> {
  const u = await usuarioAtual();
  if (!u) redirect(`/entrar?voltar=${encodeURIComponent(voltarPara)}`);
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
