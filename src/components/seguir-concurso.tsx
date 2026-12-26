"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

/**
 * Concurso escolhido no menu do topo (id do cargo), visto pelo navegador. O seletor do topo grava aqui;
 * as páginas que dependem do concurso (o cronograma) leem, mesmo quando a página veio de um cache antigo.
 */
let atual: string | null = null;
const ouvintes = new Set<() => void>();
export function definirConcursoAtual(id: string | null) {
  if (id === atual) return;
  atual = id;
  ouvintes.forEach((f) => f());
}
function assinar(f: () => void) {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
}

const CHAVE = "totem:cronograma:concurso";

/**
 * No cronograma de um concurso: se o aluno trocou de concurso desde o último cronograma que viu,
 * leva ao cronograma do concurso novo. Quem só navega pelos filtros (sem trocar no topo) fica onde está.
 */
export function SeguirConcurso({ pagina, concursoDoCargo }: { pagina: string; concursoDoCargo: Record<string, string> }) {
  const router = useRouter();
  const escolhido = useSyncExternalStore(assinar, () => atual, () => null);
  useEffect(() => {
    if (!escolhido) return;
    let anterior: string | null = null;
    try {
      anterior = sessionStorage.getItem(CHAVE);
      sessionStorage.setItem(CHAVE, escolhido);
    } catch {}
    const destino = concursoDoCargo[escolhido];
    if (anterior && anterior !== escolhido && destino && destino !== pagina) router.replace(`/noticias/cronograma/${destino}`);
  }, [escolhido, pagina, concursoDoCargo, router]);
  return null;
}

/** Na escolha de concurso (/noticias): registra o concurso atual como visto, para o cronograma escolhido em seguida não ser trocado. */
export function RegistrarConcurso() {
  const escolhido = useSyncExternalStore(assinar, () => atual, () => null);
  useEffect(() => {
    if (!escolhido) return;
    try {
      sessionStorage.setItem(CHAVE, escolhido);
    } catch {}
  }, [escolhido]);
  return null;
}
