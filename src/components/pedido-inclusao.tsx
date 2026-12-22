"use client";

import { useActionState, useState } from "react";
import { pedirInclusao, type EstadoPedido } from "@/app/pedido/acoes";
import { Botao } from "./ui";

const campo = "w-full rounded-lg border border-line bg-bg px-3 py-2.5 text-base text-fg placeholder:text-muted focus:border-accent focus:outline-none";

/** "Não achou seu concurso?": link discreto que abre um formulário curto; o pedido vai para o admin. */
export function PedidoInclusao({ sugestao = "", texto = "Não achou seu concurso? Solicite a inclusão" }: { sugestao?: string; texto?: string }) {
  const [aberto, setAberto] = useState(false);
  const [estado, enviar, enviando] = useActionState<EstadoPedido, FormData>(pedirInclusao, {});

  if (estado.ok)
    return <p className="px-1 text-sm text-ok">Pedido enviado. Obrigado! A gente avisa no site quando o simulado sair.</p>;
  if (!aberto)
    return (
      <button type="button" onClick={() => setAberto(true)} className="cursor-pointer self-start px-1 text-left text-sm text-muted underline underline-offset-2 hover:text-fg">
        {texto}
      </button>
    );
  return (
    <form action={enviar} className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
      <p className="text-sm font-medium">Qual concurso você quer no Totem?</p>
      <label className="flex flex-col gap-1.5 text-sm">
        Órgão ou concurso
        <input name="orgao" required minLength={2} maxLength={120} defaultValue={sugestao} placeholder="Ex.: Polícia Militar do Ceará" className={campo} />
      </label>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm">
          Cargo <span className="text-muted">(opcional)</span>
          <input name="cargo" maxLength={120} placeholder="Ex.: Soldado" className={campo} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          Estado <span className="text-muted">(opcional)</span>
          <input name="uf" maxLength={40} placeholder="Ex.: CE" className={campo} />
        </label>
      </div>
      {/* Armadilha para robôs: escondida de pessoas e leitores de tela. */}
      <input name="site" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      {estado.erro && <p className="text-sm text-danger">{estado.erro}</p>}
      <div className="flex gap-2">
        <Botao type="submit" carregando={enviando}>Enviar pedido</Botao>
        <Botao type="button" variante="fantasma" onClick={() => setAberto(false)}>Cancelar</Botao>
      </div>
    </form>
  );
}
