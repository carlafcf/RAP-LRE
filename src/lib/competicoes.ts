/** Competições de robótica com participação de escolas brasileiras (códigos guardados no banco). */
export const COMPETICOES = [
  { codigo: "OBR", sigla: "OBR", nome: "Olimpíada Brasileira de Robótica" },
  { codigo: "TJR", sigla: "TJR", nome: "Torneio Juvenil de Robótica" },
  { codigo: "FLL", sigla: "FLL", nome: "FIRST LEGO League" },
  { codigo: "FTC", sigla: "FTC", nome: "FIRST Tech Challenge" },
  { codigo: "FRC", sigla: "FRC", nome: "FIRST Robotics Competition" },
  { codigo: "RCJ", sigla: "RoboCupJunior", nome: "RoboCupJunior (CBR/LARC)" },
  { codigo: "WRO", sigla: "WRO", nome: "World Robot Olympiad" },
] as const;

export type CodigoCompeticao = (typeof COMPETICOES)[number]["codigo"];
export const ehCompeticao = (c: string): c is CodigoCompeticao => COMPETICOES.some((x) => x.codigo === c);
export const siglaCompeticao = (c: string) => COMPETICOES.find((x) => x.codigo === c)?.sigla ?? c;
export const nomeCompeticao = (c: string) => COMPETICOES.find((x) => x.codigo === c)?.nome ?? c;
