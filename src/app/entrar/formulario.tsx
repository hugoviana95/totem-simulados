"use client";

import { useActionState, useState } from "react";
import { Botao } from "@/components/ui";
import { cadastrar, entrar, esqueciSenha, type EstadoForm } from "./acoes";

type Modo = "entrar" | "cadastro" | "esqueci";

const campo =
  "w-full rounded-lg border border-line bg-bg px-3.5 py-3 text-[15px] text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none";

const ACOES = { entrar, cadastro: cadastrar, esqueci: esqueciSenha };

export function FormularioEntrar({
  modoInicial,
  edital,
  editalId,
  proximo = "/painel",
  configurado = true,
}: {
  modoInicial: Modo;
  edital?: string;
  editalId?: string;
  proximo?: string;
  configurado?: boolean;
}) {
  const [modo, setModo] = useState<Modo>(modoInicial);
  const [estado, acao, enviando] = useActionState<EstadoForm, FormData>(
    (anterior, form) => ACOES[modo](anterior, form),
    undefined,
  );

  return (
    <div className="flex w-full max-w-[420px] flex-col gap-6 rounded-[14px] border border-line bg-surface p-7">
      <div className="flex flex-col gap-1.5">
        {edital && (
          <span className="self-start rounded-full border border-line px-2.5 py-1 font-mono text-xs text-accent-text">
            {edital}
          </span>
        )}
        <h1 className="text-2xl font-bold tracking-tight">
          {modo === "cadastro" ? "Crie sua conta" : modo === "esqueci" ? "Esqueci minha senha" : "Entrar"}
        </h1>
        <p className="text-sm text-muted">
          {modo === "cadastro"
            ? "O primeiro simulado é grátis. Sem cartão, sem assinatura."
            : modo === "esqueci"
              ? "Mandamos um link para você criar uma senha nova."
              : "Continue de onde parou."}
        </p>
      </div>

      {modo !== "esqueci" && (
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
      )}

      <form key={modo} action={acao} className="flex flex-col gap-4">
        <input type="hidden" name="proximo" value={proximo} />
        {editalId && <input type="hidden" name="edital" value={editalId} />}
        {modo === "cadastro" && (
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Nome
            <input name="nome" defaultValue={estado?.campos?.nome} required autoComplete="name" className={campo} />
          </label>
        )}
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          E-mail
          <input name="email" type="email" defaultValue={estado?.campos?.email} required autoComplete="email" className={campo} />
        </label>
        {modo !== "esqueci" && (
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
        )}
        {modo === "cadastro" && (
          <>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              <span>
                WhatsApp <span className="font-normal text-muted">(opcional)</span>
              </span>
              <input name="whatsapp" type="tel" defaultValue={estado?.campos?.whatsapp} inputMode="tel" autoComplete="tel" placeholder="(11) 90000-0000" className={campo} />
            </label>
            <label className="flex items-start gap-2.5 text-sm text-muted">
              <input name="avisos" type="checkbox" defaultChecked className="mt-0.5 h-4 w-4 accent-[var(--accent)]" />
              Quero receber aviso quando sair simulado novo do meu concurso.
            </label>
          </>
        )}
        {estado?.erro && (
          <p role="alert" className="rounded-lg bg-warn-soft px-3.5 py-2.5 text-sm text-warn">{estado.erro}</p>
        )}
        {estado?.aviso && (
          <p role="status" className="rounded-lg bg-ok-soft px-3.5 py-2.5 text-sm text-ok">{estado.aviso}</p>
        )}
        <Botao type="submit" tamanho="lg" disabled={enviando} className="mt-1">
          {enviando
            ? "Aguarde..."
            : modo === "cadastro"
              ? "Criar conta e começar"
              : modo === "esqueci"
                ? "Enviar link"
                : "Entrar"}
        </Botao>
      </form>

      {modo !== "cadastro" && (
        <button
          type="button"
          onClick={() => setModo(modo === "esqueci" ? "entrar" : "esqueci")}
          className="cursor-pointer text-center text-sm text-muted underline-offset-4 hover:text-fg hover:underline"
        >
          {modo === "esqueci" ? "Voltar para o login" : "Esqueci minha senha"}
        </button>
      )}
      {!configurado && (
        <p className="text-center text-xs text-muted">Prévia: o login ainda não está ligado ao banco.</p>
      )}
    </div>
  );
}
