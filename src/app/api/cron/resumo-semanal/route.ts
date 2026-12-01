import { enviarResumoSemanal } from "@/lib/resumo-semanal";

// Pode levar alguns minutos com muitos professores.
export const maxDuration = 300;

/**
 * Chamado pela tarefa agendada da Vercel (vercel.json → crons), toda segunda de manhã.
 * A Vercel envia "Authorization: Bearer <CRON_SECRET>"; sem o segredo certo, nada acontece.
 */
export async function GET(request: Request) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || request.headers.get("authorization") !== `Bearer ${segredo}`) {
    return new Response("Não autorizado", { status: 401 });
  }
  const resultado = await enviarResumoSemanal();
  return Response.json(resultado);
}
