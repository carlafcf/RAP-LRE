import { botaoEmail, enviarEmail, escaparHtml, modeloEmail } from "./email";
import { RESUMO_TERMOS, VERSAO_TERMOS } from "./termos";
import { urlDoSite } from "./site";

/**
 * Confirmação por e-mail de que o professor aceitou os termos de uso, para que ele tenha o registro.
 * Uma falha no envio não impede o uso do site (o aceite já está gravado no banco).
 */
export async function enviarConfirmacaoTermos(u: { name: string; email: string }, aceitoEm: Date) {
  const quando = aceitoEm.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "long", timeStyle: "short" });
  const link = `${urlDoSite()}/termos`;
  try {
    await enviarEmail({
      para: u.email,
      assunto: "Você aceitou os termos de uso do RAP-LRE",
      texto: [
        `Olá, ${u.name}!`,
        "",
        `Este e-mail confirma que você aceitou os termos de uso e a política de privacidade do RAP-LRE em ${quando} (horário de Brasília), com a conta ${u.email}.`,
        `Versão dos termos: ${VERSAO_TERMOS}`,
        "",
        "Pontos principais:",
        ...RESUMO_TERMOS.map((t, i) => `${i + 1}. ${t}`),
        "",
        `Texto completo: ${link}`,
        "",
        "Guarde este e-mail como registro. Se não foi você, responda a esta mensagem.",
      ].join("\n"),
      html: modeloEmail({
        titulo: "Termos de uso aceitos",
        conteudo: `<p>Olá, ${escaparHtml(u.name)}!</p>
<p>Este e-mail confirma que você aceitou os <strong>termos de uso e a política de privacidade</strong> do RAP-LRE em <strong>${escaparHtml(quando)}</strong> (horário de Brasília), com a conta ${escaparHtml(u.email)}.</p>
<p style="color:#71717a;font-size:13px">Versão dos termos: ${escaparHtml(VERSAO_TERMOS)}</p>
<p><strong>Pontos principais:</strong></p>
<ol style="padding-left:20px;line-height:1.5">${RESUMO_TERMOS.map((t) => `<li style="margin-bottom:6px">${escaparHtml(t)}</li>`).join("")}</ol>
${botaoEmail("Ler os termos completos", link)}`,
        rodape: "Guarde este e-mail como registro do seu aceite. Se não foi você, responda a esta mensagem.",
      }),
    });
  } catch (e) {
    console.error("Falha ao enviar a confirmação dos termos", e);
  }
}
