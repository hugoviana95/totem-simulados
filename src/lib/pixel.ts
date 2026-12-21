/** Pixel da Meta (anúncios). O ID é público: aparece no código de qualquer site que usa o pixel. */
export const PIXEL_ID = "1183967244618077";
/** Cookie com a escolha do aviso de cookies: "sim" ou "nao". */
export const COOKIE_CONSENTIMENTO = "totem_cookies";
/** Cookie de uso único gravado pelo servidor para o navegador disparar um evento (ex.: "cadastro"). */
export const COOKIE_EVENTO = "totem_evento";

type Fbq = (acao: string, ...args: unknown[]) => void;

/** Dispara um evento no pixel. Não faz nada se o pixel não foi carregado (sem consentimento). */
export function rastrear(evento: string, dados?: Record<string, unknown>, personalizado = false, tentativa = 0) {
  const fbq = (window as unknown as { fbq?: Fbq }).fbq;
  if (fbq) return fbq(personalizado ? "trackCustom" : "track", evento, dados);
  // O pixel carrega depois da página: se a pessoa aceitou os cookies, espera um pouco e tenta de novo.
  const aceitou = document.cookie.includes(`${COOKIE_CONSENTIMENTO}=sim`);
  if (aceitou && tentativa < 5) setTimeout(() => rastrear(evento, dados, personalizado, tentativa + 1), 1000);
}
