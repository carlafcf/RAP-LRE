import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { usuarioAtual } from "@/lib/sessao";
import { TAMANHO_MAXIMO, TIPOS_PERMITIDOS, salvarLocal, tipoPermitido, usaBlob } from "@/lib/armazenamento";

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
  if (process.env.VERCEL) {
    return NextResponse.json(
      { erro: "Armazenamento de arquivos não configurado. Conecte um Vercel Blob ao projeto." },
      { status: 503 },
    );
  }
  if (!(await usuarioAtual())) return NextResponse.json({ erro: "Faça login para enviar arquivos." }, { status: 401 });

  const form = await request.formData();
  const arquivo = form.get("arquivo");
  if (!(arquivo instanceof File)) return NextResponse.json({ erro: "Arquivo ausente" }, { status: 400 });
  if (arquivo.size > TAMANHO_MAXIMO) return NextResponse.json({ erro: "Arquivo maior que 50 MB" }, { status: 400 });
  if (!tipoPermitido(arquivo.type || "application/octet-stream")) {
    return NextResponse.json({ erro: "Tipo de arquivo não permitido" }, { status: 400 });
  }
  return NextResponse.json({ url: await salvarLocal(arquivo) });
}
