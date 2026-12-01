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
  /** Já aceitou os termos e informou estado, cidade e interesses no primeiro acesso (pode usar o site). */
  perfilCompleto: boolean;
  /** Já aceitou os termos de uso. */
  termosAceitos: boolean;
};

const emailsAdmin = () =>
  (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

/** Usuário logado, ou null. Lê o papel e o perfil do banco (podem mudar durante a sessão). */
export async function usuarioAtual(): Promise<Usuario | null> {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) return null;
  const u = await db.user.findUnique({
    where: { id: sessao.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerified: true,
      image: true,
      papel: true,
      perfilCompletoEm: true,
      termosAceitosEm: true,
    },
  });
  if (!u) return null;
  // Quem está em ADMIN_EMAILS vira administrador ao entrar (para o primeiro admin, sem precisar de terminal).
  // Só com e-mail confirmado (login pelo Google): o cadastro por senha não prova que o e-mail é da pessoa.
  if (u.papel !== "ADMIN" && u.emailVerified && emailsAdmin().includes(u.email.toLowerCase())) {
    await db.user.update({ where: { id: u.id }, data: { papel: "ADMIN" } });
    u.papel = "ADMIN";
  }
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    image: u.image,
    papel: u.papel as Papel,
    perfilCompleto: Boolean(u.perfilCompletoEm && u.termosAceitosEm),
    termosAceitos: Boolean(u.termosAceitosEm),
  };
}

/** Caminho interno seguro para voltar depois do login (evita redirecionar para outros sites). */
export function caminhoInterno(voltar: string | undefined | null, padrao = "/") {
  return voltar?.startsWith("/") && !voltar.startsWith("//") && !voltar.startsWith("/\\") ? voltar : padrao;
}

/**
 * Exige login, os termos aceitos e o primeiro acesso concluído.
 * Sem sessão: tela de entrada. Sem termos: aceite dos termos. Sem perfil: boas-vindas.
 */
export async function exigirUsuario(voltarPara = "/"): Promise<Usuario> {
  const u = await usuarioAtual();
  const voltar = encodeURIComponent(voltarPara);
  if (!u) redirect(`/entrar?voltar=${voltar}`);
  if (!u.termosAceitos) redirect(`/aceitar-termos?voltar=${voltar}`);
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
