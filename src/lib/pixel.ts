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

/**
 * Valor do cookie de cadastro: "cadastro:<id da conta>". O id vira o event_id do CompleteRegistration
 * (cadastro:<id>), o mesmo em todos os caminhos (e-mail, Google), para a Meta desduplicar.
 */
export function eventoCadastro(usuarioId?: string) {
  return usuarioId ? `cadastro:${usuarioId}` : "cadastro";
}

import {
  converterCadastroGoogle,
  converterGoogle,
  GOOGLE_ADS_ABRIU_CADASTRO,
  GOOGLE_ADS_CLIQUE_GRATIS,
  GOOGLE_ADS_COMECOU_CADASTRO,
  GOOGLE_ADS_COMPRA,
  GOOGLE_ADS_SIMULADO,
} from "./google-ads";

type Fbq = (acao: string, ...args: unknown[]) => void;

/** Dispara um evento no pixel. Tenta de novo por alguns segundos enquanto o pixel carrega. */
export function rastrear(
  evento: string,
  dados?: Record<string, unknown>,
  personalizado = false,
  idEvento?: string,
  tentativa = 0,
) {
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

/** Início do simulado grátis (uma vez por tentativa): ViewContent e IniciouSimuladoGratis na Meta, conversão no Google Ads. */
export function iniciouSimuladoGratis(chaveTentativa: string, simulado: { id: string; titulo: string }) {
  try {
    const k = `totem:pixel:gratis-google:${chaveTentativa}`;
    if (!localStorage.getItem(k)) {
      localStorage.setItem(k, "1");
      converterGoogle(GOOGLE_ADS_SIMULADO, { transaction_id: `gratis:${chaveTentativa}` });
    }
  } catch {}
  rastrearUmaVez(`ver:${chaveTentativa}`, "ViewContent", {
    content_ids: [simulado.id],
    content_name: simulado.titulo,
    content_type: "simulado_gratis",
  });
  rastrearUmaVez(`gratis:${chaveTentativa}`, "IniciouSimuladoGratis", { simulado: simulado.id }, true);
}

/** true se a pessoa tocou em "Ok" no aviso de cookies (cookie totem_cookies = "sim"). */
function aceitouCookies() {
  try {
    return document.cookie.split("; ").some((c) => c === `${COOKIE_CONSENTIMENTO}=sim`);
  } catch {
    return false;
  }
}

function eventoAnalytics(nome: string, dados: Record<string, unknown>) {
  const gtag = (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag;
  gtag?.("event", nome, dados);
}

/**
 * Começou um simulado (grátis ou pago), uma vez por tentativa e só para quem aceitou os cookies:
 * IniciouSimulado na Meta (event_id inicio:<tentativa>) e iniciou_simulado no Google Analytics.
 */
export function iniciouSimulado(chaveTentativa: string, simuladoId: string, gratis: boolean) {
  if (!aceitouCookies()) return;
  const tipo = gratis ? "gratis" : "pago";
  try {
    const k = `totem:pixel:inicio:${chaveTentativa}`;
    if (localStorage.getItem(k)) return;
    localStorage.setItem(k, "1");
  } catch {}
  rastrear("IniciouSimulado", { simulado: simuladoId, tipo }, true, `inicio:${chaveTentativa}`);
  eventoAnalytics("iniciou_simulado", { simulado_id: simuladoId, tipo });
}

/**
 * Entregou o simulado, uma vez por tentativa e só para quem aceitou os cookies: EntregouSimulado na Meta
 * (event_id entrega:<tentativa>) e entregou_simulado no Analytics, com quantas questões respondeu e o total.
 * Sem nota nem dado pessoal.
 */
export function entregouSimulado(
  chaveTentativa: string,
  simuladoId: string,
  gratis: boolean,
  respondidas: number,
  total: number,
) {
  if (!aceitouCookies()) return;
  const tipo = gratis ? "gratis" : "pago";
  try {
    const k = `totem:pixel:entrega:${chaveTentativa}`;
    if (localStorage.getItem(k)) return;
    localStorage.setItem(k, "1");
  } catch {}
  const dados = { simulado: simuladoId, tipo, respondidas, total };
  rastrear("EntregouSimulado", dados, true, `entrega:${chaveTentativa}`);
  eventoAnalytics("entregou_simulado", { simulado_id: simuladoId, tipo, respondidas, total });
}

/**
 * Pix gerado (QR code na tela), uma vez por pedido, mesmo se a tela recarregar com o mesmo pedido:
 * InitiateCheckout na Meta (event_id pix:<pedido>) e begin_checkout no Google Analytics.
 */
export function registrarPixGerado(pedido: string, item: { chave: string; nome: string }, valor: number) {
  const tipo = item.chave.startsWith("pacote:") ? "pacote" : "avulso";
  try {
    const k = `totem:pixel:pix:${pedido}`;
    if (localStorage.getItem(k)) return;
    localStorage.setItem(k, "1");
  } catch {}
  rastrear(
    "InitiateCheckout",
    { value: valor, currency: "BRL", content_ids: [item.chave], content_type: "product", content_category: tipo, num_items: 1 },
    false,
    `pix:${pedido}`,
  );
  const gtag = (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag;
  gtag?.("event", "begin_checkout", {
    currency: "BRL",
    value: valor,
    payment_type: "pix",
    pedido,
    items: [{ item_id: item.chave, item_name: item.nome, item_category: tipo, price: valor, quantity: 1 }],
  });
}

/** Compra paga: Purchase na Meta e conversão de compra (com valor) no Google Ads. */
export function registrarCompra(pedido: string, simuladoId: string, valor: number) {
  rastrear(
    "Purchase",
    { value: valor, currency: "BRL", content_ids: [simuladoId], content_type: "product" },
    false,
    `compra:${pedido}`,
  );
  converterGoogle(GOOGLE_ADS_COMPRA, { value: valor, currency: "BRL", transaction_id: pedido });
}

/**
 * Etapa antes do cadastro, uma vez por visita (aba): evento personalizado na Meta e conversão no Google Ads.
 * Nunca envia o que a pessoa digita: só o fato de a etapa ter acontecido.
 */
function etapaDoCadastro(chave: string, evento: string, rotuloGoogle: string, dados?: Record<string, unknown>) {
  try {
    const k = `totem:etapa:${chave}`;
    if (sessionStorage.getItem(k)) return;
    sessionStorage.setItem(k, "1");
  } catch {}
  rastrear(evento, dados, true);
  converterGoogle(rotuloGoogle);
}

/** Tocou em "Fazer o Simulado 1 grátis" (página do concurso). */
export const clicouSimuladoGratis = (concurso: string) =>
  etapaDoCadastro("clique-gratis", "ClicouSimuladoGratis", GOOGLE_ADS_CLIQUE_GRATIS, { concurso });
/** Abriu a tela de cadastro (/entrar no modo "Criar conta"). */
export const abriuCadastro = () => etapaDoCadastro("abriu-cadastro", "AbriuCadastro", GOOGLE_ADS_ABRIU_CADASTRO);
/** Começou a preencher o cadastro (primeiro campo digitado ou toque em "Criar conta com Google"). */
export const comecouCadastro = () => etapaDoCadastro("comecou-cadastro", "ComecouCadastro", GOOGLE_ADS_COMECOU_CADASTRO);

/** Dispara o evento só uma vez neste navegador para a mesma chave (ex.: um cadastro, uma tentativa). */
export function rastrearUmaVez(chave: string, evento: string, dados?: Record<string, unknown>, personalizado = false) {
  try {
    const k = `totem:pixel:${chave}`;
    if (localStorage.getItem(k)) return;
    localStorage.setItem(k, "1");
  } catch {}
  rastrear(evento, dados, personalizado, chave);
}
