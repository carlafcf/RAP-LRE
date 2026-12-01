import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { db } from "./db";
import { botaoEmail, enviarEmail, escaparHtml, modeloEmail } from "./email";

export const googleHabilitado = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

/** Endereço público. Na Vercel, sem BETTER_AUTH_URL, usa o domínio de produção do projeto. */
const baseURL =
  process.env.BETTER_AUTH_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined);

export const auth = betterAuth({
  baseURL,
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    resetPasswordTokenExpiresIn: 60 * 60, // 1 hora
    // Depois de trocar a senha, as sessões abertas em outros aparelhos são encerradas.
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await enviarEmail({
        para: user.email,
        assunto: "Redefinir sua senha no RAP-LRE",
        texto: `Olá, ${user.name}!\n\nRecebemos um pedido para redefinir sua senha. Abra o link abaixo (vale por 1 hora):\n${url}\n\nSe não foi você, ignore este e-mail.`,
        html: modeloEmail({
          titulo: "Redefinir sua senha",
          conteudo: `<p>Olá, ${escaparHtml(user.name)}!</p><p>Recebemos um pedido para redefinir sua senha. O link vale por 1 hora.</p>${botaoEmail("Criar nova senha", url)}<p style="color:#71717a;font-size:13px">Se não foi você, é só ignorar este e-mail: sua senha continua a mesma.</p>`,
        }),
      });
    },
  },
  socialProviders: googleHabilitado
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID!,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        },
      }
    : {},
  user: {
    additionalFields: {
      // ADMIN, MODERADOR ou PROFESSOR. Só pode ser alterado pelo admin, nunca no cadastro.
      papel: { type: "string", required: false, defaultValue: "PROFESSOR", input: false },
    },
  },
  plugins: [nextCookies()], // deve ser o último plugin
});
