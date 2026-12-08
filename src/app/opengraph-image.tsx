import { TAMANHO_PREVIA, imagemDePrevia } from "@/lib/previa";

export const alt = "RAP-LRE · Repositório de aulas de robótica";
export const size = TAMANHO_PREVIA;
export const contentType = "image/png";

export default function Image() {
  return imagemDePrevia({
    titulo: "Aulas de robótica feitas por professores, para professores",
    etiquetas: ["Planos de aula", "Fotos e código", "Pastas para organizar"],
    rodape: "Desenvolvido pelo grupo de pesquisa NatalNet - UFRN",
  });
}
