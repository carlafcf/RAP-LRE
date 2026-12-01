import { db } from "@/lib/db";
import { assinaturaValida } from "@/lib/resumo-semanal";
import { urlDoSite } from "@/lib/site";

function pagina(titulo: string, texto: string, status = 200) {
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titulo}</title></head>
<body style="font-family:system-ui,sans-serif;background:#f6f5ff;margin:0;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:16px">
<main style="background:#fff;border-radius:20px;padding:32px;max-width:440px;box-shadow:0 10px 30px rgba(49,46,129,.08)">
<h1 style="margin:0 0 12px;font-size:22px">${titulo}</h1><p style="color:#52525b;line-height:1.5">${texto}</p>
<p><a href="${urlDoSite()}" style="color:#4f46e5;font-weight:bold">Ir para o RAP-LRE</a></p></main></body></html>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8" } });
}

async function descadastrar(request: Request) {
  const url = new URL(request.url);
  const usuarioId = url.searchParams.get("u") ?? "";
  const token = url.searchParams.get("t") ?? "";
  if (!usuarioId || !assinaturaValida(usuarioId, token)) {
    return pagina("Link inválido", "Este link para deixar de receber o resumo não é válido. Você pode desligar o resumo em “Meu perfil”.", 400);
  }
  await db.user.updateMany({ where: { id: usuarioId }, data: { resumoSemanal: false } });
  return pagina(
    "Pronto, você não vai mais receber o resumo",
    "Não enviaremos mais o resumo semanal por e-mail. Se mudar de ideia, é só ligar de novo em “Meu perfil”.",
  );
}

export const GET = descadastrar;
// Programas de e-mail que oferecem "cancelar inscrição" com um clique usam POST.
export const POST = descadastrar;
