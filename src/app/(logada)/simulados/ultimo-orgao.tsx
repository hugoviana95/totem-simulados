"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const CHAVE = "totem:orgao";

/** Guarda no navegador o último órgão aberto (para o atalho na tela de carreiras). */
export function LembrarOrgao({ id }: { id: string }) {
  useEffect(() => {
    try {
      localStorage.setItem(CHAVE, id);
    } catch {}
  }, [id]);
  return null;
}

/** Atalho para o último órgão aberto, se ele ainda estiver na lista. */
export function AtalhoUltimoOrgao({ orgaos }: { orgaos: { id: string; sigla: string; nome: string }[] }) {
  const [salvo, setSalvo] = useState<string | null>(null);
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- preferência só existe no navegador
      setSalvo(localStorage.getItem(CHAVE));
    } catch {}
  }, []);
  const o = salvo ? orgaos.find((x) => x.id === salvo) : undefined;
  if (!o) return null;
  return (
    <Link
      href={`/simulados?orgao=${o.id}`}
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent bg-accent-soft p-4 hover:brightness-110"
    >
      <span className="flex flex-col gap-0.5">
        <span className="text-xs font-semibold tracking-[0.06em] text-accent-text uppercase">Continuar de onde parou</span>
        <span className="font-semibold">
          {o.sigla} · {o.nome}
        </span>
      </span>
      <span className="text-sm font-medium text-accent-text">Ver simulados →</span>
    </Link>
  );
}
