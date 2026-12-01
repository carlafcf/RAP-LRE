/**
 * Envio de e-mails pelo Resend (https://resend.com), usando a API HTTP direto.
 * Sem RESEND_API_KEY (desenvolvimento), o e-mail é só mostrado no log do servidor.
 */
export type Email = { para: string; assunto: string; html: string; texto: string; cabecalhos?: Record<string, string> };

const REMETENTE = () => process.env.EMAIL_REMETENTE || "RAP-LRE <onboarding@resend.dev>";
export const emailConfigurado = () => Boolean(process.env.RESEND_API_KEY);

function corpo(e: Email) {
  return { from: REMETENTE(), to: [e.para], subject: e.assunto, html: e.html, text: e.texto, headers: e.cabecalhos };
}

async function chamar(caminho: string, dados: unknown) {
  const resp = await fetch(`https://api.resend.com${caminho}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(dados),
  });
  if (!resp.ok) throw new Error(`Resend respondeu ${resp.status}: ${await resp.text()}`);
}

export async function enviarEmail(e: Email) {
  if (!emailConfigurado()) {
    console.info(`[e-mail não enviado: RESEND_API_KEY ausente]\nPara: ${e.para}\nAssunto: ${e.assunto}\n${e.texto}\n`);
    return;
  }
  await chamar("/emails", corpo(e));
}

/** Vários e-mails de uma vez (o Resend aceita até 100 por chamada). */
export async function enviarEmailsEmLote(emails: Email[]) {
  if (!emailConfigurado()) {
    for (const e of emails) await enviarEmail(e);
    return;
  }
  for (let i = 0; i < emails.length; i += 100) {
    await chamar("/emails/batch", emails.slice(i, i + 100).map(corpo));
  }
}

const escapar = (t: string) =>
  t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Modelo visual simples dos e-mails do RAP-LRE. `conteudo` é HTML já montado (com textos escapados). */
export function modeloEmail({ titulo, conteudo, rodape }: { titulo: string; conteudo: string; rodape?: string }) {
  return `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f6f5ff;font-family:Arial,Helvetica,sans-serif;color:#18181b">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:20px;overflow:hidden">
<tr><td style="background:linear-gradient(135deg,#4f46e5,#c026d3);background-color:#4f46e5;padding:24px 28px;color:#ffffff;font-size:20px;font-weight:bold">🤖 RAP-LRE</td></tr>
<tr><td style="padding:28px"><h1 style="margin:0 0 16px;font-size:22px">${escapar(titulo)}</h1>${conteudo}</td></tr>
${rodape ? `<tr><td style="padding:16px 28px 24px;color:#71717a;font-size:12px;border-top:1px solid #f4f4f5">${rodape}</td></tr>` : ""}
</table></td></tr></table></body></html>`;
}

export function botaoEmail(texto: string, url: string) {
  return `<p style="margin:24px 0"><a href="${escapar(url)}" style="background:#4f46e5;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:12px;font-weight:bold;display:inline-block">${escapar(texto)}</a></p>`;
}

export { escapar as escaparHtml };
