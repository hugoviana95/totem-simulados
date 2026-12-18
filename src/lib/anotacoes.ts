import type { Letra } from "./dados";

/** Trecho grifado dentro de um bloco de texto (posições em caracteres). */
export type Trecho = { inicio: number; fim: number };

/**
 * Anotações do aluno durante a prova: grifos, alternativas riscadas e traços de caneta.
 * Ficam só no navegador (não vão para o banco nem entram na correção).
 */
export type Anotacoes = {
  /** id do bloco de texto (ex.: "enunciado:12", "alt:12:B", "texto:1A1-I:0") → trechos grifados. */
  grifos: Record<string, Trecho[]>;
  /** número da questão → alternativas riscadas. */
  riscadas: Record<number, Letra[]>;
  /** número da questão → traços de caneta (lista de pontos x,y em px, relativos à área da questão). */
  tracos: Record<number, number[][]>;
};

export const anotacoesVazias = (): Anotacoes => ({ grifos: {}, riscadas: {}, tracos: {} });

const prefixo = (simuladoId: string) => `totem:anotacoes:${simuladoId}:`;

/** Lê as anotações desta tentativa e apaga as de tentativas antigas do mesmo simulado. */
export function lerAnotacoes(simuladoId: string, tentativa: string): Anotacoes {
  try {
    const chave = prefixo(simuladoId) + tentativa;
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.startsWith(prefixo(simuladoId)) && k !== chave) localStorage.removeItem(k);
    }
    const bruto = localStorage.getItem(chave);
    return bruto ? { ...anotacoesVazias(), ...(JSON.parse(bruto) as Anotacoes) } : anotacoesVazias();
  } catch {
    return anotacoesVazias();
  }
}

export function salvarAnotacoes(simuladoId: string, tentativa: string, a: Anotacoes) {
  try {
    localStorage.setItem(prefixo(simuladoId) + tentativa, JSON.stringify(a));
  } catch {}
}

export function apagarAnotacoes(simuladoId: string) {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.startsWith(prefixo(simuladoId))) localStorage.removeItem(k);
    }
  } catch {}
}

/** Junta um trecho novo aos existentes, unindo os que se sobrepõem ou encostam. */
export function juntarTrecho(trechos: Trecho[], novo: Trecho): Trecho[] {
  const todos = [...trechos, novo].sort((a, b) => a.inicio - b.inicio);
  const saida: Trecho[] = [];
  for (const t of todos) {
    const ultimo = saida[saida.length - 1];
    if (ultimo && t.inicio <= ultimo.fim) ultimo.fim = Math.max(ultimo.fim, t.fim);
    else saida.push({ ...t });
  }
  return saida;
}
