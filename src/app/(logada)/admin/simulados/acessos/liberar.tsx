"use client";

import { Input } from "@/components/shadcn/input";
import { useActionState } from "react";
import { liberarAcesso, type ResultadoLiberacao } from "../acoes";

export function LiberarAcesso({ simulado }: { simulado: string }) {
  const [resultado, acao, enviando] = useActionState<ResultadoLiberacao, FormData>(liberarAcesso, null);
  return (
    <form action={acao} className="flex flex-col gap-2">
      <input type="hidden" name="simulado" value={simulado} />
      <label htmlFor="email" className="text-sm font-medium">
        E-mail da conta do aluno
      </label>
      <div className="flex flex-wrap gap-2">
        <Input
          id="email"
          name="email"
          type="email"
          required
          placeholder="aluno@email.com"
          className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <button
          type="submit"
          disabled={enviando}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-ink transition hover:opacity-90 disabled:opacity-60"
        >
          {enviando ? "Liberando..." : "Liberar acesso"}
        </button>
      </div>
      {resultado && <p className={`text-sm ${resultado.ok ? "text-ok" : "text-danger"}`}>{resultado.mensagem}</p>}
    </form>
  );
}
