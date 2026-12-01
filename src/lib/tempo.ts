const rtf = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });

/** "agora há pouco", "há 5 minutos", "ontem", "há 3 semanas"... */
export function tempoRelativo(data: Date, agora = Date.now()): string {
  const s = Math.round((data.getTime() - agora) / 1000);
  const abs = Math.abs(s);
  if (abs < 60) return "agora há pouco";
  const unidades: [Intl.RelativeTimeFormatUnit, number][] = [
    ["minute", 60],
    ["hour", 3600],
    ["day", 86400],
    ["week", 604800],
    ["month", 2592000],
    ["year", 31536000],
  ];
  let [unidade, segundos] = unidades[0];
  for (const [u, seg] of unidades) if (abs >= seg) [unidade, segundos] = [u, seg];
  return rtf.format(Math.round(s / segundos), unidade);
}
