/**
 * Google Ads: tag do Google (gtag.js) e a conversão "Cadastro".
 * Os dois valores vêm da conta do Google Ads (Metas → Conversões → Cadastro → Configurar tag).
 * Vazios, nada é carregado nem enviado. São públicos: aparecem no código da página.
 */
export const GOOGLE_ADS_ID = "AW-18655511175"; // ex.: "AW-123456789"
export const GOOGLE_ADS_CADASTRO = "mQyHCIGN-tQdEIeF0r9F"; // rótulo da conversão, ex.: "AbC-D_efG-h12_34-567"
/** Conversões secundárias (vazias = não envia): início do simulado grátis e compra com valor. */
export const GOOGLE_ADS_SIMULADO = "LIxFCLv_utUdEIeF0r9F";
export const GOOGLE_ADS_COMPRA = "Q6A-CLj_utUdEIeF0r9F";
/** Etapas antes do cadastro (secundárias; vazias = não envia): tocou no botão do grátis, abriu e começou a preencher o cadastro. */
export const GOOGLE_ADS_CLIQUE_GRATIS = "C4nMCI7JldYdEIeF0r9F";
export const GOOGLE_ADS_ABRIU_CADASTRO = "Nl2CCInKldYdEIeF0r9F";
export const GOOGLE_ADS_COMECOU_CADASTRO = "ehMvCPzLldYdEIeF0r9F";

/** Fila do gtag + config, no <head>. A tag guarda o gclid do anúncio num cookie próprio até o cadastro. */
export const GTAG_SCRIPT = GOOGLE_ADS_ID
  ? `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('js',new Date());gtag('config','${GOOGLE_ADS_ID}');`
  : "";
export const GTAG_LIB = GOOGLE_ADS_ID ? `https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_ID}` : "";

type Gtag = (...args: unknown[]) => void;

/** Envia uma conversão do Google Ads pelo rótulo (sem rótulo, não envia). */
export function converterGoogle(rotulo: string, dados: Record<string, unknown> = {}) {
  if (!GOOGLE_ADS_ID || !rotulo) return;
  const gtag = (window as unknown as { gtag?: Gtag }).gtag;
  gtag?.("event", "conversion", { send_to: `${GOOGLE_ADS_ID}/${rotulo}`, ...dados });
}

/** Conversão "Cadastro" no Google Ads. transaction_id evita contar o mesmo cadastro duas vezes. */
export function converterCadastroGoogle(id?: string) {
  if (!GOOGLE_ADS_ID || !GOOGLE_ADS_CADASTRO) return;
  const gtag = (window as unknown as { gtag?: Gtag }).gtag;
  gtag?.("event", "conversion", { send_to: `${GOOGLE_ADS_ID}/${GOOGLE_ADS_CADASTRO}`, ...(id ? { transaction_id: id } : {}) });
}
