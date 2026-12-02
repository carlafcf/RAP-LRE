"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { estiloBotaoEntrada, estiloInputEntrada } from "@/components/cartao-entrada";

export function FormularioNovaSenha({ token }: { token: string }) {
  const router = useRouter();
  const [pendente, setPendente] = useState(false);
  const [erro, setErro] = useState<string>();

  async function enviar(form: FormData) {
    const senha = String(form.get("senha"));
    if (senha !== String(form.get("confirmacao"))) return setErro("As senhas não são iguais.");
    setPendente(true);
    setErro(undefined);
    const { error } = await authClient.resetPassword({ newPassword: senha, token });
    setPendente(false);
    if (error) {
      setErro(
        error.code === "INVALID_TOKEN"
          ? "Este link expirou ou já foi usado. Peça um novo."
          : (error.message ?? "Não foi possível trocar a senha."),
      );
      return;
    }
    router.push("/entrar?senha=redefinida");
  }

  return (
    <form
      // onSubmit (e não action): assim o que foi digitado continua nos campos quando dá erro.
      onSubmit={(e) => {
        e.preventDefault();
        enviar(new FormData(e.currentTarget));
      }} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-extrabold tracking-tight">Crie uma nova senha</h1>
        <p className="text-zinc-600 dark:text-zinc-400">Use pelo menos 8 caracteres.</p>
      </div>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Nova senha
        <input name="senha" type="password" required minLength={8} autoComplete="new-password" autoFocus className={estiloInputEntrada} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Repita a nova senha
        <input name="confirmacao" type="password" required minLength={8} autoComplete="new-password" className={estiloInputEntrada} />
      </label>
      {erro && (
        <p role="alert" className="text-sm text-red-600">
          {erro}{" "}
          {erro.includes("expirou") && (
            <Link href="/esqueci-senha" className="font-semibold underline">
              Pedir novo link
            </Link>
          )}
        </p>
      )}
      <button disabled={pendente} className={estiloBotaoEntrada}>
        {pendente ? "Salvando..." : "Salvar nova senha"}
      </button>
    </form>
  );
}
