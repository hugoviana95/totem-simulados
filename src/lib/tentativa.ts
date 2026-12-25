import type { Letra } from "./dados";

/**
 * Guarda a tentativa no navegador durante a prévia.
 * No produto real, cada resposta é salva no Supabase e a entrega é corrigida no servidor.
 */
export type Tentativa = {
  inicio: number; // epoch ms
  respostas: Record<number, Letra>;
  revisar: number[];
  /** ms gastos em cada questão (número → ms), só com a aba visível. */
  tempos?: Record<number, number>;
  entregueEm?: number;
  /** Índice da questão na tela (para voltar nela ao recarregar a página). */
  atual?: number;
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

/** "1min 05s" / "42s" */
export function formatarSegundos(ms: number) {
  const seg = Math.round(ms / 1000);
  const m = Math.floor(seg / 60);
  const s = seg % 60;
  return m ? `${m}min ${String(s).padStart(2, "0")}s` : `${s}s`;
}

/** Apaga as cópias locais de tentativas antigas do simulado (com banco, a chave é "<simulado>:<tentativa>"). */
export function apagarTentativasAntigas(simuladoId: string, manter: string) {
  try {
    const prefixo = chave(`${simuladoId}:`);
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.startsWith(prefixo) && k !== chave(manter)) localStorage.removeItem(k);
    }
  } catch {}
}
