import type { Letra } from "./dados";

/**
 * Guarda a tentativa no navegador durante a prévia.
 * No produto real, cada resposta é salva no Supabase e a entrega é corrigida no servidor.
 */
export type Tentativa = {
  inicio: number; // epoch ms
  respostas: Record<number, Letra>;
  revisar: number[];
  entregueEm?: number;
};

const chave = (id: string) => `totem:tentativa:${id}`;

export function lerTentativa(id: string): Tentativa | null {
  try {
    const bruto = localStorage.getItem(chave(id));
    return bruto ? (JSON.parse(bruto) as Tentativa) : null;
  } catch {
    return null;
  }
}

export function salvarTentativa(id: string, t: Tentativa) {
  try {
    localStorage.setItem(chave(id), JSON.stringify(t));
  } catch {}
}

export function apagarTentativa(id: string) {
  try {
    localStorage.removeItem(chave(id));
  } catch {}
}
