"use client";

import { Checkbox } from "@/components/shadcn/checkbox";
import { Input } from "@/components/shadcn/input";
import { useActionState } from "react";
import { Botao } from "@/components/ui";
import { excluirConta, salvarDados, trocarEmail, trocarSenha, type EstadoConta } from "./acoes";

const campo =
  "w-full rounded-lg border border-line bg-bg px-3.5 py-3 text-base text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none";

function Aviso({ estado }: { estado: EstadoConta }) {
  if (estado?.erro) return <p role="alert" className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-sm text-danger">{estado.erro}</p>;
  if (estado?.ok) return <p role="status" className="rounded-lg bg-ok-soft px-3.5 py-2.5 text-sm text-ok">{estado.ok}</p>;
  return null;
}

export function FormDados({ nome, whatsapp, avisos }: { nome: string; whatsapp: string; avisos: boolean }) {
  const [estado, acao, enviando] = useActionState(salvarDados, undefined);
  return (
    <form action={acao} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Nome
        <Input name="nome" defaultValue={nome} required minLength={2} maxLength={80} autoComplete="name" className={campo} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        WhatsApp <span className="font-normal text-muted">(opcional)</span>
        <Input name="whatsapp" defaultValue={whatsapp} inputMode="tel" autoComplete="tel" placeholder="(81) 90000-0000" className={campo} />
      </label>
      <label className="flex items-center gap-2.5 text-sm">
        <Checkbox name="avisos" defaultChecked={avisos} />
        Quero receber avisos de simulados novos e editais
      </label>
      <Aviso estado={estado} />
      <Botao type="submit" variante="secundario" carregando={enviando} className="w-fit">
        Salvar dados
      </Botao>
    </form>
  );
}

export function FormEmail({ email }: { email: string }) {
  const [estado, acao, enviando] = useActionState(trocarEmail, undefined);
  return (
    <form action={acao} className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        E-mail atual: <span className="text-fg">{email}</span>
      </p>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        E-mail novo
        <Input name="email" type="email" required autoComplete="email" className={campo} />
      </label>
      <Aviso estado={estado} />
      <Botao type="submit" variante="secundario" carregando={enviando} className="w-fit">
        Trocar e-mail
      </Botao>
    </form>
  );
}

export function FormSenha() {
  const [estado, acao, enviando] = useActionState(trocarSenha, undefined);
  return (
    <form action={acao} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Senha nova
        <Input name="senha" type="password" required minLength={8} autoComplete="new-password" className={campo} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Repita a senha
        <Input name="confirmar" type="password" required minLength={8} autoComplete="new-password" className={campo} />
      </label>
      <Aviso estado={estado} />
      <Botao type="submit" variante="secundario" carregando={enviando} className="w-fit">
        Trocar senha
      </Botao>
    </form>
  );
}

export function FormExcluir() {
  const [estado, acao, enviando] = useActionState(excluirConta, undefined);
  return (
    <details className="group">
      <summary className="cursor-pointer list-none text-sm font-medium text-danger underline">Quero excluir minha conta</summary>
      <form
        action={acao}
        onSubmit={(e) => {
          if (!window.confirm("Excluir a conta de vez? Isso não pode ser desfeito.")) e.preventDefault();
        }}
        className="mt-4 flex flex-col gap-4"
      >
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Para confirmar, digite EXCLUIR
          <Input name="confirmacao" required autoComplete="off" className={campo} />
        </label>
        <Aviso estado={estado} />
        <div>
          <button
            type="submit"
            disabled={enviando}
            className="rounded-lg border border-danger px-4 py-2.5 text-sm font-medium text-danger hover:bg-danger-soft focus-visible:bg-danger-soft disabled:opacity-60"
          >
            {enviando ? "Excluindo…" : "Excluir minha conta"}
          </button>
        </div>
      </form>
    </details>
  );
}
