"use client";

import { Input } from "@/components/shadcn/input";
import { useActionState } from "react";
import { Botao } from "@/components/ui";
import { redefinirSenha } from "./acoes";

const campo =
  "w-full rounded-lg border border-line bg-bg px-3.5 py-3 text-base text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none";

export function FormularioRedefinir() {
  const [estado, acao, enviando] = useActionState(redefinirSenha, undefined);
  return (
    <form action={acao} className="flex w-full max-w-[420px] flex-col gap-4 rounded-[14px] border border-line bg-surface p-7">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-bold tracking-tight">Criar senha nova</h1>
        <p className="text-sm text-muted">Use pelo menos 8 caracteres.</p>
      </div>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Senha nova
        <Input name="senha" type="password" required minLength={8} autoComplete="new-password" className={campo} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Repita a senha
        <Input name="confirmar" type="password" required minLength={8} autoComplete="new-password" className={campo} />
      </label>
      {estado?.erro && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-sm text-danger">{estado.erro}</p>
      )}
      <Botao type="submit" tamanho="lg" carregando={enviando} className="mt-1">
        Salvar senha
      </Botao>
    </form>
  );
}
