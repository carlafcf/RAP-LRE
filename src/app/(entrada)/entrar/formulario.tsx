"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

const estiloInput =
  "w-full rounded-xl border border-[var(--borda-entrada)] bg-transparent px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15";

export function FormularioEntrar({ google, voltar, aviso }: { google: boolean; voltar: string; aviso?: string }) {
  const router = useRouter();
  const [modo, setModo] = useState<"entrar" | "cadastrar">("entrar");
  const [erro, setErro] = useState<string>();
  const [pendente, setPendente] = useState<"email" | "google" | null>(null);

  // Depois de entrar, passa pelas boas-vindas: no primeiro acesso ela pede estado, cidade e interesses.
  const destino = `/boas-vindas?voltar=${encodeURIComponent(voltar)}`;

  async function entrarComGoogle() {
    setErro(undefined);
    setPendente("google");
    const { error } = await authClient.signIn.social({ provider: "google", callbackURL: destino });
    if (error) {
      setPendente(null);
      setErro("Não foi possível entrar com o Google. Tente novamente.");
    }
  }

  async function enviar(form: FormData) {
    setErro(undefined);
    const email = String(form.get("email"));
    const password = String(form.get("senha"));
    if (modo === "cadastrar" && password !== String(form.get("confirmacao"))) {
      setErro("As senhas não são iguais. Digite a mesma senha nos dois campos.");
      return;
    }
    setPendente("email");
    const { error } =
      modo === "entrar"
        ? await authClient.signIn.email({ email, password })
        : await authClient.signUp.email({ name: String(form.get("nome")), email, password });
    if (error) {
      setPendente(null);
      setErro(
        modo === "entrar"
          ? "E-mail ou senha incorretos."
          : error.code === "USER_ALREADY_EXISTS"
            ? "Já existe uma conta com este e-mail."
            : (error.message ?? "Não foi possível criar a conta."),
      );
      return;
    }
    router.push(destino);
    router.refresh();
  }

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight">
          {modo === "entrar" ? "Que bom ter você aqui" : "Crie sua conta"}
        </h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          {modo === "entrar"
            ? "Entre para encontrar e compartilhar aulas de robótica."
            : "Leva menos de um minuto. Depois, é só escolher seus interesses."}
        </p>
      </div>

      {google && (
        <button
          type="button"
          onClick={entrarComGoogle}
          disabled={pendente !== null}
          className="flex items-center justify-center gap-3 rounded-xl border border-[var(--borda-entrada)] bg-[var(--cartao-entrada)] px-4 py-3 text-sm font-semibold shadow-sm transition hover:-translate-y-0.5 hover:shadow-md disabled:opacity-60"
        >
          <IconeGoogle />
          {pendente === "google" ? "Abrindo o Google..." : "Continuar com Google"}
        </button>
      )}

      {google && (
        <div className="flex items-center gap-3 text-xs text-zinc-500">
          <span className="h-px flex-1 bg-[var(--borda-entrada)]" />
          ou com e-mail
          <span className="h-px flex-1 bg-[var(--borda-entrada)]" />
        </div>
      )}

      {aviso && (
        <p role="status" className="rounded-xl bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
          {aviso}
        </p>
      )}

      <form
      // onSubmit (e não action): assim o que foi digitado continua nos campos quando dá erro.
      onSubmit={(e) => {
        e.preventDefault();
        enviar(new FormData(e.currentTarget));
      }} className="flex flex-col gap-4">
        {modo === "cadastrar" && (
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Nome
            <input name="nome" required autoComplete="name" placeholder="Como você quer ser chamado(a)" className={estiloInput} />
          </label>
        )}
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          E-mail
          <input name="email" type="email" required autoComplete="email" placeholder="voce@escola.edu.br" className={estiloInput} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Senha
          <input
            name="senha"
            type="password"
            required
            minLength={8}
            autoComplete={modo === "entrar" ? "current-password" : "new-password"}
            placeholder={modo === "cadastrar" ? "Mínimo de 8 caracteres" : "Sua senha"}
            className={estiloInput}
          />
        </label>
        {modo === "cadastrar" && (
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Confirme a senha
            <input
              name="confirmacao"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="Digite a senha de novo"
              className={estiloInput}
            />
          </label>
        )}
        {modo === "entrar" && (
          <Link href="/esqueci-senha" className="-mt-2 self-end text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
            Esqueci minha senha
          </Link>
        )}

        {erro && (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:bg-red-950/60 dark:text-red-300">
            {erro}
          </p>
        )}

        <button
          type="submit"
          disabled={pendente !== null}
          className="rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:-translate-y-0.5 hover:bg-indigo-700 disabled:opacity-60"
        >
          {pendente === "email" ? "Aguarde..." : modo === "entrar" ? "Entrar" : "Criar conta"}
        </button>
      </form>

      <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
        {modo === "entrar" ? "Ainda não tem conta?" : "Já tem conta?"}{" "}
        <button
          type="button"
          onClick={() => {
            setModo(modo === "entrar" ? "cadastrar" : "entrar");
            setErro(undefined);
          }}
          className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
        >
          {modo === "entrar" ? "Criar conta" : "Entrar"}
        </button>
      </p>
    </div>
  );
}

function IconeGoogle() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
