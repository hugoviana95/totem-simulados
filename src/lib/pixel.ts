/** Pixel da Meta (anúncios). O ID é público: aparece no código de qualquer site que usa o pixel. */
export const PIXEL_ID = "1183967244618077";
/** Código-base da Meta (init + 1º PageView), colocado no <head> do HTML. */
export const PIXEL_SCRIPT = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${PIXEL_ID}');fbq('track','PageView');`;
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
