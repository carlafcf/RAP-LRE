"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { BotaoEnviar, Campo, estiloCampo } from "@/components/ui";

export function FormularioEntrar({ google, voltar }: { google: boolean; voltar: string }) {
  const router = useRouter();
  const [modo, setModo] = useState<"entrar" | "cadastrar">("entrar");
  const [erro, setErro] = useState<string>();
  const [pendente, setPendente] = useState(false);

  async function enviar(form: FormData) {
    setErro(undefined);
    setPendente(true);
    const email = String(form.get("email"));
    const password = String(form.get("senha"));
    const { error } =
      modo === "entrar"
        ? await authClient.signIn.email({ email, password })
        : await authClient.signUp.email({ name: String(form.get("nome")), email, password });
    setPendente(false);
    if (error) {
      setErro(
        modo === "entrar"
          ? "E-mail ou senha incorretos."
          : error.code === "USER_ALREADY_EXISTS"
            ? "Já existe uma conta com este e-mail."
            : (error.message ?? "Não foi possível criar a conta."),
      );
      return;
    }
    router.push(voltar);
    router.refresh();
  }

  return (
    <div className="flex max-w-sm flex-col gap-5">
      <div className="flex gap-2 text-sm">
        {(["entrar", "cadastrar"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setModo(m)}
            className={`rounded-md px-3 py-1.5 font-semibold ${modo === m ? "bg-zinc-200 dark:bg-zinc-800" : "text-zinc-500"}`}
          >
            {m === "entrar" ? "Entrar" : "Criar conta"}
          </button>
        ))}
      </div>

      <form action={enviar} className="flex flex-col gap-4">
        {modo === "cadastrar" && (
          <Campo rotulo="Nome">
            <input name="nome" required className={estiloCampo} />
          </Campo>
        )}
        <Campo rotulo="E-mail">
          <input name="email" type="email" required autoComplete="email" className={estiloCampo} />
        </Campo>
        <Campo rotulo="Senha">
          <input
            name="senha"
            type="password"
            required
            minLength={8}
            autoComplete={modo === "entrar" ? "current-password" : "new-password"}
            className={estiloCampo}
          />
        </Campo>
        {erro && <p className="text-sm text-red-600">{erro}</p>}
        <BotaoEnviar pendente={pendente}>{modo === "entrar" ? "Entrar" : "Criar conta"}</BotaoEnviar>
      </form>

      {google && (
        <>
          <p className="text-center text-xs text-zinc-500">ou</p>
          <button
            type="button"
            onClick={() => authClient.signIn.social({ provider: "google", callbackURL: voltar })}
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-semibold dark:border-zinc-700"
          >
            Entrar com Google
          </button>
        </>
      )}
    </div>
  );
}
