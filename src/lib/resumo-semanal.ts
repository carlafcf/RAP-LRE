import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "./db";
import { botaoEmail, enviarEmailsEmLote, escaparHtml, modeloEmail, type Email } from "./email";
import { contarAvisos } from "./comentarios";
import { urlDoSite } from "./site";
import { buscarAulas, dadosLeitor, type AulaCartao } from "./vitrine";

const SUGESTOES = 5;
/** Intervalo mínimo entre dois resumos para a mesma pessoa (evita duplicar se a tarefa rodar de novo). */
const INTERVALO_MINIMO = 6 * 24 * 60 * 60 * 1000;

// ---------------------------------------------------------------------------
// Link para deixar de receber (funciona sem login)
// ---------------------------------------------------------------------------

const assinar = (usuarioId: string) =>
  createHmac("sha256", process.env.BETTER_AUTH_SECRET ?? "desenvolvimento").update(`resumo:${usuarioId}`).digest("base64url");

export const linkDescadastro = (usuarioId: string) =>
  `${urlDoSite()}/api/resumo/sair?u=${encodeURIComponent(usuarioId)}&t=${assinar(usuarioId)}`;

export function assinaturaValida(usuarioId: string, token: string) {
  const esperado = Buffer.from(assinar(usuarioId));
  const recebido = Buffer.from(token);
  return esperado.length === recebido.length && timingSafeEqual(esperado, recebido);
}

// ---------------------------------------------------------------------------
// Conteúdo
// ---------------------------------------------------------------------------

/** Aulas que valem a pena para o professor: as mais bem pontuadas para ele que ainda não viu na prática. */
export async function sugestoesParaProfessor(usuarioId: string): Promise<AulaCartao[]> {
  const leitor = await dadosLeitor(usuarioId);
  return buscarAulas({
    leitor,
    ordem: "relevancia",
    limite: SUGESTOES,
    onde: {
      autorId: { not: usuarioId },
      execucoes: { none: { usuarioId } },
      itensPasta: { none: { pasta: { usuarioId } } },
    },
  });
}

function montarEmail(u: { id: string; name: string; email: string }, aulas: AulaCartao[], avisos: number): Email {
  const site = urlDoSite();
  const primeiroNome = u.name.split(" ")[0];
  const descadastro = linkDescadastro(u.id);

  const detalhes = (a: AulaCartao) =>
    [a.disciplinas.map((d) => d.nome).join(", "), a.kits[0], a.linguagem].filter(Boolean).join(" · ");
  const sinais = (a: AulaCartao) =>
    [a.execucoes ? `${a.execucoes} execuções` : "", a.curtidas ? `${a.curtidas} curtidas` : "", a.nova ? "nova" : ""]
      .filter(Boolean)
      .join(" · ");

  const listaHtml = aulas
    .map(
      (a) => `<tr><td style="padding:12px 0;border-bottom:1px solid #f4f4f5">
<a href="${site}/aulas/${a.id}" style="font-size:16px;font-weight:bold;color:#4f46e5;text-decoration:none">${escaparHtml(a.titulo)}</a>
${a.objetivo ? `<div style="color:#3f3f46;font-size:14px;margin-top:4px">${escaparHtml(a.objetivo.slice(0, 180))}${a.objetivo.length > 180 ? "…" : ""}</div>` : ""}
<div style="color:#71717a;font-size:12px;margin-top:4px">${escaparHtml([detalhes(a), a.autor ? `por ${a.autor.nome}` : "", sinais(a)].filter(Boolean).join(" — "))}</div>
</td></tr>`,
    )
    .join("");

  const avisosHtml = avisos
    ? `<p style="background:#fef3c7;border-radius:12px;padding:12px 14px;font-size:14px">🔔 Você tem <strong>${avisos} ${avisos === 1 ? "aviso novo" : "avisos novos"}</strong> no RAP-LRE. <a href="${site}/avisos" style="color:#4f46e5">Ver avisos</a></p>`
    : "";

  const html = modeloEmail({
    titulo: `${primeiroNome}, aulas que valem a pena ver esta semana`,
    conteudo: `${avisosHtml}
${aulas.length ? `<p style="color:#3f3f46">Separamos aulas de robótica com base nos seus interesses e no que professores estão levando para a sala:</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${listaHtml}</table>` : ""}
${botaoEmail("Explorar o catálogo", `${site}/aulas`)}`,
    rodape: `Você recebe este resumo uma vez por semana. <a href="${descadastro}" style="color:#71717a">Não quero mais receber</a> · Também dá para mudar em <a href="${site}/perfil" style="color:#71717a">Meu perfil</a>.`,
  });

  const texto = [
    `Olá, ${primeiroNome}!`,
    avisos ? `\nVocê tem ${avisos} aviso(s) novo(s): ${site}/avisos` : "",
    aulas.length ? "\nAulas que valem a pena ver esta semana:\n" : "",
    ...aulas.map((a) => `- ${a.titulo}${a.autor ? ` (por ${a.autor.nome})` : ""}\n  ${site}/aulas/${a.id}`),
    `\nExplorar o catálogo: ${site}/aulas`,
    `\nPara não receber mais este resumo: ${descadastro}`,
  ].join("\n");

  return {
    para: u.email,
    assunto: aulas.length ? `${aulas.length} aulas de robótica para você ver esta semana` : "Você tem avisos novos no RAP-LRE",
    html,
    texto,
    cabecalhos: { "List-Unsubscribe": `<${descadastro}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
  };
}

// ---------------------------------------------------------------------------
// Envio
// ---------------------------------------------------------------------------

/** Envia o resumo para todos que querem receber e não receberam nos últimos 6 dias. */
export async function enviarResumoSemanal({
  apenasUsuarioId,
  ignorarIntervalo = false,
}: { apenasUsuarioId?: string; ignorarIntervalo?: boolean } = {}) {
  const limite = new Date(ignorarIntervalo ? Date.now() + 1000 : Date.now() - INTERVALO_MINIMO);
  const usuarios = await db.user.findMany({
    where: {
      ...(apenasUsuarioId && { id: apenasUsuarioId }),
      resumoSemanal: true,
      perfilCompletoEm: { not: null },
      termosAceitosEm: { not: null },
      OR: [{ ultimoResumoEm: null }, { ultimoResumoEm: { lt: limite } }],
    },
    select: { id: true, name: true, email: true },
  });

  const emails: Email[] = [];
  const enviados: string[] = [];
  for (const u of usuarios) {
    const [aulas, avisos] = await Promise.all([sugestoesParaProfessor(u.id), contarAvisos(u.id)]);
    if (aulas.length === 0 && avisos === 0) continue; // nada de útil para mandar
    emails.push(montarEmail(u, aulas, avisos));
    enviados.push(u.id);
  }

  await enviarEmailsEmLote(emails);
  if (enviados.length) {
    await db.user.updateMany({ where: { id: { in: enviados } }, data: { ultimoResumoEm: new Date() } });
  }
  return { candidatos: usuarios.length, enviados: enviados.length };
}
