"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { estiloBotaoEntrada, estiloInputEntrada } from "@/components/cartao-entrada";

export function FormularioEsqueci() {
  const [enviado, setEnviado] = useState<string>();
  const [pendente, setPendente] = useState(false);
  const [erro, setErro] = useState<string>();

  async function enviar(form: FormData) {
    setPendente(true);
    setErro(undefined);
    const email = String(form.get("email"));
    const { error } = await authClient.requestPasswordReset({ email, redirectTo: "/redefinir-senha" });
    setPendente(false);
    // Por segurança, a resposta é a mesma exista ou não uma conta com esse e-mail.
    if (error && error.status !== 400) setErro("Não foi possível enviar agora. Tente de novo em alguns minutos.");
    else setEnviado(email);
  }

  if (enviado) {
    return (
      <div className="flex flex-col gap-4">
        <span className="text-4xl" aria-hidden="true">📬</span>
        <h1 className="text-2xl font-extrabold tracking-tight">Confira seu e-mail</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Se existir uma conta com <strong>{enviado}</strong>, enviamos um link para criar uma nova senha. Ele vale por 1 hora.
          Veja também a caixa de spam.
        </p>
        <p className="text-sm text-zinc-500">
          Você entra com o Google? Então não precisa de senha: é só usar “Continuar com Google”.
        </p>
        <Link href="/entrar" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
          ← Voltar para entrar
        </Link>
      </div>
    );
  }

  return (
    <form
      // onSubmit (e não action): assim o que foi digitado continua nos campos quando dá erro.
      onSubmit={(e) => {
        e.preventDefault();
        enviar(new FormData(e.currentTarget));
      }} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-extrabold tracking-tight">Esqueceu a senha?</h1>
        <p className="text-zinc-600 dark:text-zinc-400">Informe o e-mail da sua conta e enviaremos um link para criar uma nova.</p>
      </div>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        E-mail
        <input name="email" type="email" required autoComplete="email" autoFocus placeholder="voce@escola.edu.br" className={estiloInputEntrada} />
      </label>
      {erro && <p role="alert" className="text-sm text-red-600">{erro}</p>}
      <button disabled={pendente} className={estiloBotaoEntrada}>
        {pendente ? "Enviando..." : "Enviar link"}
      </button>
      <Link href="/entrar" className="text-center text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
        ← Voltar para entrar
      </Link>
    </form>
  );
}
