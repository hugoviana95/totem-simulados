/**
 * Datas do site sempre no horário de Brasília (America/Sao_Paulo), nunca em UTC.
 * Contar dias em UTC errava das 21h à meia-noite (já era "amanhã" em UTC).
 */
export const FUSO = "America/Sao_Paulo";

const formatoDia = new Intl.DateTimeFormat("en-CA", { timeZone: FUSO, year: "numeric", month: "2-digit", day: "2-digit" });

/** Dia de hoje em Brasília, como "AAAA-MM-DD". */
export function hojeBrasilia(agoraMs: number): string {
  return formatoDia.format(new Date(agoraMs));
}

/** Dia (em Brasília) de um instante ISO, como "DD/MM". */
export function diaMesBrasilia(iso: string): string {
  const [, m, d] = hojeBrasilia(new Date(iso).getTime()).split("-");
  return `${d}/${m}`;
}

/** Dias de calendário entre hoje (em Brasília) e uma data "DD/MM/AAAA". 0 = hoje; negativo = já passou. */
export function diasAte(dataBR: string, agoraMs: number): number | null {
  const m = dataBR.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const [a, me, d] = hojeBrasilia(agoraMs).split("-").map(Number);
  return Math.round((Date.UTC(+m[3], +m[2] - 1, +m[1]) - Date.UTC(a, me - 1, d)) / 86_400_000);
}
