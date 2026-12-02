import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { usuarioAtual } from "@/lib/sessao";
import {
  TAMANHO_MAXIMO,
  TAMANHO_MAXIMO_SERVIDOR,
  TIPOS_PERMITIDOS,
  blobPeloServidor,
  salvarLocal,
  salvarNoBlob,
  tipoPermitido,
  tokenBlob,
  usaBlob,
} from "@/lib/armazenamento";

/**
 * Upload de arquivos.
 * - JSON: protocolo de upload direto do Vercel Blob (gera um token para o navegador).
 * - multipart/form-data: salvamento local, usado só quando o Vercel Blob não está configurado.
 */
export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    if (!usaBlob) return NextResponse.json({ erro: "Vercel Blob não configurado" }, { status: 400 });
    const body = (await request.json()) as HandleUploadBody;
    try {
      const resposta = await handleUpload({
        token: tokenBlob(),
        body,
        request,
        onBeforeGenerateToken: async () => {
          // O callback de conclusão chamado pela Vercel não tem sessão; só a geração do token exige login.
          if (!(await usuarioAtual())) throw new Error("Faça login para enviar arquivos.");
          return {
            allowedContentTypes: TIPOS_PERMITIDOS,
            maximumSizeInBytes: TAMANHO_MAXIMO,
            addRandomSuffix: true,
          };
        },
      });
      return NextResponse.json(resposta);
    } catch (e) {
      return NextResponse.json({ erro: (e as Error).message }, { status: 400 });
    }
  }

  if (usaBlob) return NextResponse.json({ erro: "Use o upload direto" }, { status: 400 });
  // Na Vercel o disco é somente leitura: sem o Blob não há onde guardar arquivos.
  if (process.env.VERCEL && !blobPeloServidor) {
    console.error(
      "Upload recusado: nenhum Vercel Blob conectado (faltam BLOB_READ_WRITE_TOKEN e BLOB_STORE_ID). " +
        "Conecte o Blob em Storage e faça um Redeploy.",
    );
    return NextResponse.json(
      {
        erro:
          "O envio de arquivos ainda não está configurado no site. Avise a administração " +
          "(é preciso conectar o Vercel Blob ao projeto e publicar de novo).",
      },
      { status: 503 },
    );
  }
  const usuario = await usuarioAtual();
  if (!usuario) return NextResponse.json({ erro: "Faça login para enviar arquivos." }, { status: 401 });

  const form = await request.formData();
  const arquivo = form.get("arquivo");
  if (!(arquivo instanceof File)) return NextResponse.json({ erro: "Arquivo ausente" }, { status: 400 });
  const limite = blobPeloServidor ? TAMANHO_MAXIMO_SERVIDOR : TAMANHO_MAXIMO;
  if (arquivo.size > limite) {
    return NextResponse.json({ erro: `Arquivo maior que ${blobPeloServidor ? "4,5" : "50"} MB` }, { status: 400 });
  }
  if (!tipoPermitido(arquivo.type || "application/octet-stream")) {
    return NextResponse.json({ erro: "Tipo de arquivo não permitido" }, { status: 400 });
  }
  try {
    return NextResponse.json({ url: blobPeloServidor ? await salvarNoBlob(arquivo) : await salvarLocal(arquivo) });
  } catch (e) {
    console.error("Falha ao salvar arquivo:", e);
    // Administradores veem o motivo técnico, para conseguir corrigir a configuração.
    const detalhe = usuario.papel === "ADMIN" ? ` (detalhe para o admin: ${(e as Error).message})` : "";
    return NextResponse.json({ erro: `Não foi possível salvar o arquivo. Tente de novo.${detalhe}` }, { status: 500 });
  }
}
