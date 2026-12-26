/** Cookie com a origem da 1ª visita (UTM, gclid, fbclid, página de entrada, referência), gravado pelo navegador. */
export const COOKIE_ORIGEM = "totem_origem";

export type Origem = {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  gclid?: string;
  fbclid?: string;
  pagina?: string;
  ref?: string;
  em?: string; // ISO da 1ª visita
};

export const CAMPOS_URL = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "fbclid"] as const;

/** Lê o cookie (JSON), limitando o tamanho de cada campo. */
export function lerOrigem(bruto: string | undefined): Origem | null {
  if (!bruto) return null;
  try {
    const o = JSON.parse(decodeURIComponent(bruto)) as Record<string, unknown>;
    const limpo: Origem = {};
    for (const k of [...CAMPOS_URL, "pagina", "ref", "em"] as const) {
      const v = o[k];
      if (typeof v === "string" && v) limpo[k] = v.slice(0, 500);
    }
    return limpo;
  } catch {
    return null;
  }
}
