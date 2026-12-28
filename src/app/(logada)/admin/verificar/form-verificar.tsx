"use client";

import { useState, useTransition } from "react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/shadcn/input-otp";
import { Label } from "@/components/shadcn/label";
import { Botao, Cartao } from "@/components/ui";
import { confirmarCodigo, iniciarCadastro } from "./acoes";

type Cadastro = { fator: string; qr: string; segredo: string };

/** Tela do código: na primeira vez mostra o QR para o aplicativo; depois só pede os 6 números. */
export function FormVerificar({ cadastrado, proximo }: { cadastrado: boolean; proximo: string }) {
  const [cadastro, setCadastro] = useState<Cadastro | null>(null);
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState("");
  const [gerando, gerar] = useTransition();
  const [conferindo, conferir] = useTransition();
  const [entrando, setEntrando] = useState(false);
  const pedeCodigo = cadastrado || cadastro;

  function gerarQr() {
    setErro("");
    gerar(async () => {
      const r = await iniciarCadastro();
      if ("erro" in r) setErro(r.erro);
      else setCadastro(r);
    });
  }

  function enviar(valor = codigo) {
    if (valor.length !== 6) return setErro("Digite os 6 números do aplicativo.");
    setErro("");
    conferir(async () => {
      const r = await confirmarCodigo(valor, cadastro?.fator);
      if (r.erro) {
        setErro(r.erro);
        setCodigo("");
        return;
      }
      setEntrando(true);
      window.location.assign(proximo);
    });
  }

  return (
    <Cartao className="flex w-full max-w-[420px] flex-col gap-5 p-6">
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium tracking-[0.08em] text-muted uppercase">Administração</span>
        <h1 className="text-2xl font-bold tracking-tight">Verificação em duas etapas</h1>
        <p className="text-sm leading-relaxed text-muted">
          {cadastrado
            ? "Abra o aplicativo autenticador no celular e digite o código do Totem Simulados."
            : cadastro
              ? "Leia o QR code com o aplicativo autenticador (Google Authenticator, Microsoft Authenticator ou outro) e digite o código que aparecer."
              : "A administração pede um código do celular a cada login. Para começar, cadastre um aplicativo autenticador, como o Google Authenticator."}
        </p>
      </div>

      {!pedeCodigo && (
        <Botao onClick={gerarQr} carregando={gerando} className="self-start">
          Gerar QR code
        </Botao>
      )}

      {cadastro && (
        <div className="flex flex-col items-center gap-3">
          {/* O QR vem do Supabase como SVG em data URI. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cadastro.qr} alt="QR code para o aplicativo autenticador" width={180} height={180} className="rounded-lg bg-white p-2" />
          <p className="text-center text-xs text-muted">
            Não dá para ler? Digite esta chave no aplicativo:
            <span className="mt-1 block font-medium break-all text-foreground select-all">{cadastro.segredo}</span>
          </p>
        </div>
      )}

      {pedeCodigo && (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            enviar();
          }}
        >
          <Label htmlFor="codigo">Código de 6 números</Label>
          <InputOTP
            id="codigo"
            maxLength={6}
            inputMode="numeric"
            pattern="^[0-9]*$"
            autoComplete="one-time-code"
            autoFocus
            value={codigo}
            onChange={setCodigo}
            onComplete={enviar}
            disabled={conferindo || entrando}
          >
            <InputOTPGroup>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <InputOTPSlot key={i} index={i} className="size-11 text-lg tabular-nums" aria-invalid={Boolean(erro) || undefined} />
              ))}
            </InputOTPGroup>
          </InputOTP>
          <Botao type="submit" carregando={conferindo || entrando} className="self-start">
            Confirmar
          </Botao>
        </form>
      )}

      {erro && (
        <p role="alert" className="text-sm text-warn">
          {erro}
        </p>
      )}
    </Cartao>
  );
}
