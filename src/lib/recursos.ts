/**
 * Liga/desliga recursos do sistema.
 * A IA (gerar aula, adaptar aula, gerar código) fica desativada até estar pronta.
 * Para reativar, defina NEXT_PUBLIC_IA_ATIVA=1 nas variáveis de ambiente e publique de novo.
 */
export const IA_ATIVA = process.env.NEXT_PUBLIC_IA_ATIVA === "1";

export const MSG_IA_DESATIVADA = "Os recursos com IA ainda não estão disponíveis. Em breve!";
