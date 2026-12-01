/** Motivos de denúncia (sem acesso ao banco: pode ser usado no navegador). */
export const MOTIVOS_DENUNCIA = {
  IMAGEM_SEM_AUTORIZACAO: "Fotos ou vídeos de alunos sem autorização",
  CONTEUDO_INCORRETO: "Conteúdo incorreto ou perigoso",
  COPIA_SEM_CREDITO: "Cópia de outra aula sem dar crédito",
  CONTEUDO_INADEQUADO: "Conteúdo ofensivo ou inadequado",
  OUTRO: "Outro motivo",
} as const;

export type MotivoDenuncia = keyof typeof MOTIVOS_DENUNCIA;
export const ehMotivo = (m: string): m is MotivoDenuncia => m in MOTIVOS_DENUNCIA;
