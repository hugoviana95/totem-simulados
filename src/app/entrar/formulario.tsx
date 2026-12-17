"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Botao } from "@/components/ui";

type Modo = "entrar" | "cadastro";

const campo =
  "w-full rounded-lg border border-line bg-bg px-3.5 py-3 text-[15px] text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none";

export function FormularioEntrar({ modoInicial, edital }: { modoInicial: Modo; edital?: string }) {
  const [modo, setModo] = useState<Modo>(modoInicial);
  const [enviando, setEnviando] = useState(false);
  const router = useRouter();

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    // TODO: Supabase Auth (signUp / signInWithPassword).
    router.push("/painel");
  }

  return (
    <div className="flex w-full max-w-[420px] flex-col gap-6 rounded-[14px] border border-line bg-surface p-7">
      <div className="flex flex-col gap-1.5">
        {edital && (
          <span className="self-start rounded-full border border-line px-2.5 py-1 font-mono text-xs text-accent-text">
            {edital}
          </span>
        )}
        <h1 className="text-2xl font-bold tracking-tight">
          {modo === "cadastro" ? "Crie sua conta" : "Entrar"}
        </h1>
        <p className="text-sm text-muted">
          {modo === "cadastro"
            ? "O primeiro simulado é grátis. Sem cartão, sem assinatura."
            : "Continue de onde parou."}
        </p>
      </div>

      <div role="tablist" aria-label="Entrar ou criar conta" className="grid grid-cols-2 gap-1 rounded-lg border border-line p-1 text-sm">
        {(["entrar", "cadastro"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={modo === m}
            onClick={() => setModo(m)}
            className={`cursor-pointer rounded-md px-3 py-2.5 font-medium ${modo === m ? "bg-accent-soft text-accent-text" : "text-muted hover:text-fg"}`}
          >
            {m === "entrar" ? "Já tenho conta" : "Criar conta"}
          </button>
        ))}
      </div>

      <form onSubmit={enviar} className="flex flex-col gap-4">
        {modo === "cadastro" && (
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Nome
            <input name="nome" required autoComplete="name" className={campo} />
          </label>
        )}
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          E-mail
          <input name="email" type="email" required autoComplete="email" className={campo} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Senha
          <input
            name="senha"
            type="password"
            required
            minLength={8}
            autoComplete={modo === "cadastro" ? "new-password" : "current-password"}
            className={campo}
          />
        </label>
        {modo === "cadastro" && (
          <>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              <span>
                WhatsApp <span className="font-normal text-muted">(opcional)</span>
              </span>
              <input name="whatsapp" type="tel" inputMode="tel" autoComplete="tel" placeholder="(11) 90000-0000" className={campo} />
            </label>
            <label className="flex items-start gap-2.5 text-sm text-muted">
              <input name="avisos" type="checkbox" defaultChecked className="mt-0.5 h-4 w-4 accent-[var(--accent)]" />
              Quero receber aviso quando sair simulado novo do meu concurso.
            </label>
          </>
        )}
        <Botao type="submit" tamanho="lg" disabled={enviando} className="mt-1">
          {modo === "cadastro" ? "Criar conta e começar" : "Entrar"}
        </Botao>
      </form>

      {modo === "entrar" && (
        <a href="#" className="text-center text-sm text-muted underline-offset-4 hover:text-fg hover:underline">
          Esqueci minha senha
        </a>
      )}
      <p className="text-center font-mono text-xs text-muted">Prévia: o login ainda não está ligado ao banco.</p>
    </div>
  );
}
