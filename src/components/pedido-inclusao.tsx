"use client";

import { Input } from "@/components/shadcn/input";
import { useActionState, useState } from "react";
import { pedirInclusao, type EstadoPedido } from "@/app/pedido/acoes";
import { Botao } from "./ui";

const campo = "w-full rounded-lg border border-line bg-bg px-3 py-2.5 text-base text-fg placeholder:text-muted focus:border-accent focus:outline-none";

/** "Não achou seu concurso?": link discreto que abre um formulário curto; o pedido vai para o admin. */
export function PedidoInclusao({ sugestao = "", pergunta = "Não achou seu concurso?", texto = "Solicite a inclusão" }: { sugestao?: string; pergunta?: string; texto?: string }) {
  const [aberto, setAberto] = useState(false);
  const [estado, enviar, enviando] = useActionState<EstadoPedido, FormData>(pedirInclusao, {});

  if (estado.ok)
    return <p className="px-1 text-sm text-ok">Pedido enviado. Obrigado! A gente avisa no site quando o simulado sair.</p>;
  if (!aberto)
    return (
      <p className="px-1 text-sm text-muted">
        {pergunta && `${pergunta} `}
        <button type="button" onClick={() => setAberto(true)} className="cursor-pointer text-fg underline underline-offset-4 hover:text-muted">
          {texto}
        </button>
      </p>
    );
  return (
    <form action={enviar} className="flex w-full flex-col gap-3 rounded-xl border border-line bg-surface p-4">
      <p className="text-sm font-medium">Qual concurso você quer no Totem?</p>
      <label className="flex flex-col gap-1.5 text-sm">
        Órgão ou concurso
        <Input name="orgao" required minLength={2} maxLength={120} defaultValue={sugestao} placeholder="Ex.: Polícia Militar do Ceará" className={campo} />
      </label>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm">
          Cargo <span className="text-muted">(opcional)</span>
          <Input name="cargo" maxLength={120} placeholder="Ex.: Soldado" className={campo} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          Estado <span className="text-muted">(opcional)</span>
          <Input name="uf" maxLength={40} placeholder="Ex.: CE" className={campo} />
        </label>
      </div>
      {/* Armadilha para robôs: escondida de pessoas e leitores de tela. */}
      <Input name="site" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      {estado.erro && <p className="text-sm text-danger">{estado.erro}</p>}
      <div className="flex gap-2">
        <Botao type="submit" carregando={enviando}>Enviar pedido</Botao>
        <Botao type="button" variante="fantasma" onClick={() => setAberto(false)}>Cancelar</Botao>
      </div>
    </form>
  );
}
