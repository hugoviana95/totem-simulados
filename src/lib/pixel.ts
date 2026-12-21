/** Pixel da Meta (anúncios). O ID é público: aparece no código de qualquer site que usa o pixel. */
export const PIXEL_ID = "1183967244618077";
/** Cookie gravado quando a pessoa clica Ok no aviso de cookies. */
export const COOKIE_CONSENTIMENTO = "totem_cookies";
/** Cookie de uso único gravado pelo servidor para o navegador disparar um evento (ex.: "cadastro"). */
export const COOKIE_EVENTO = "totem_evento";

type Fbq = (acao: string, ...args: unknown[]) => void;

/** Dispara um evento no pixel. Tenta de novo por alguns segundos enquanto o pixel carrega. */
export function rastrear(evento: string, dados?: Record<string, unknown>, personalizado = false, tentativa = 0) {
  const fbq = (window as unknown as { fbq?: Fbq }).fbq;
  if (fbq) {
    const acao = personalizado ? "trackCustom" : "track";
    // Sem dados, chama só com o nome do evento (o fbevents não espera null).
    return dados ? fbq(acao, evento, dados) : fbq(acao, evento);
  }
  // O pixel carrega depois da página: espera um pouco e tenta de novo.
  if (tentativa < 5) setTimeout(() => rastrear(evento, dados, personalizado, tentativa + 1), 1000);
}
