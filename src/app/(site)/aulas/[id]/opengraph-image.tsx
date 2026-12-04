import { db } from "@/lib/db";
import { resumoAnos } from "@/lib/anos-escolares";
import { siglaCompeticao } from "@/lib/competicoes";
import { carregarImagem } from "@/lib/imagens";
import { TAMANHO_PREVIA, imagemDePrevia } from "@/lib/previa";

export const alt = "Plano de aula de robótica no RAP-LRE";
export const size = TAMANHO_PREVIA;
export const contentType = "image/png";

/** Imagem que aparece quando o link da aula é compartilhado (WhatsApp, redes sociais...). */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const aula = await db.aula.findUnique({
    where: { id },
    select: {
      titulo: true,
      bloqueada: true,
      anosEscolares: true,
      duracaoMinutos: true,
      competicoes: true,
      autor: { select: { name: true } },
      disciplinas: { select: { nome: true }, orderBy: { nome: "asc" } },
      arquivos: { where: { tipo: "FOTO_ROBO" }, orderBy: { criadoEm: "asc" }, take: 1, select: { url: true } },
    },
  });
  // Aula inexistente ou bloqueada: prévia genérica, sem revelar nada dela.
  if (!aula || aula.bloqueada) return imagemDePrevia({ titulo: "Planos de aula de robótica feitos por professores" });

  const foto = aula.arquivos[0] ? await carregarImagem(aula.arquivos[0].url) : null;
  const publico = [resumoAnos(aula.anosEscolares), aula.duracaoMinutos ? `${aula.duracaoMinutos} min` : ""].filter(Boolean).join(" · ");
  return imagemDePrevia({
    titulo: aula.titulo,
    etiquetas: [
      ...aula.disciplinas.map((d) => d.nome).slice(0, 2),
      ...aula.competicoes.map((c) => `Prepara para ${siglaCompeticao(c)}`).slice(0, 1),
      publico,
    ].filter(Boolean),
    rodape: aula.autor ? `Plano de aula de ${aula.autor.name}` : undefined,
    foto: foto ? `data:image/${foto.format === "jpg" ? "jpeg" : "png"};base64,${foto.data.toString("base64")}` : null,
  });
}
