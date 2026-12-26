/** Pixel da Meta (anúncios). O ID é público: aparece no código de qualquer site que usa o pixel. */
export const PIXEL_ID = "1183967244618077";
/** Fila do pixel + init + 1º PageView, no <head> do HTML. */
export const PIXEL_SCRIPT = `!function(f,n){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[]}(window);fbq('init','${PIXEL_ID}');fbq('track','PageView');`;
/** Biblioteca da Meta. Carregada pelo next/script (o React tirava do <head> a tag inserida pelo código padrão). */
export const PIXEL_LIB = "https://connect.facebook.net/en_US/fbevents.js";
/** Cookie gravado quando a pessoa clica Ok no aviso de cookies. */
export const COOKIE_CONSENTIMENTO = "totem_cookies";
/** Cookie de uso único gravado pelo servidor para o navegador disparar um evento (ex.: "cadastro"). */
export const COOKIE_EVENTO = "totem_evento";

import { converterCadastroGoogle } from "./google-ads";

type Fbq = (acao: string, ...args: unknown[]) => void;

/** Dispara um evento no pixel. Tenta de novo por alguns segundos enquanto o pixel carrega. */
export function rastrear(evento: string, dados?: Record<string, unknown>, personalizado = false, idEvento?: string, tentativa = 0) {
  const fbq = (window as unknown as { fbq?: Fbq }).fbq;
  if (fbq) {
    const acao = personalizado ? "trackCustom" : "track";
    // eventID: a Meta junta envios repetidos do mesmo evento (e, no futuro, o da API de Conversões).
    if (idEvento) return fbq(acao, evento, dados ?? {}, { eventID: idEvento });
    // Sem dados, chama só com o nome do evento (o fbevents não espera null).
    return dados ? fbq(acao, evento, dados) : fbq(acao, evento);
  }
  // O pixel carrega depois da página: espera um pouco e tenta de novo.
  if (tentativa < 5) setTimeout(() => rastrear(evento, dados, personalizado, idEvento, tentativa + 1), 1000);
}

/** Cadastro de conta nova: CompleteRegistration na Meta e a conversão "Cadastro" no Google Ads. */
export function registrarCadastro(usuarioId?: string) {
  if (usuarioId) {
    try {
      const k = `totem:pixel:cadastro:${usuarioId}`;
      if (localStorage.getItem(k)) return;
      localStorage.setItem(k, "1");
    } catch {}
  }
  rastrear("CompleteRegistration", undefined, false, usuarioId ? `cadastro:${usuarioId}` : undefined);
  converterCadastroGoogle(usuarioId);
}

/** Dispara o evento só uma vez neste navegador para a mesma chave (ex.: um cadastro, uma tentativa). */
export function rastrearUmaVez(chave: string, evento: string, dados?: Record<string, unknown>, personalizado = false) {
  try {
    const k = `totem:pixel:${chave}`;
    if (localStorage.getItem(k)) return;
    localStorage.setItem(k, "1");
  } catch {}
  rastrear(evento, dados, personalizado, chave);
}
