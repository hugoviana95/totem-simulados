"use client";

import { Checkbox } from "@/components/shadcn/checkbox";
import { Input } from "@/components/shadcn/input";
import { useActionState, useEffect, useState } from "react";
import { Botao, botaoClasses, ConteudoBotao } from "@/components/ui";
import { cadastrar, entrar, entrarComGoogle, esqueciSenha, type EstadoForm } from "./acoes";
import { useFormStatus } from "react-dom";
import { BotaoGoogle } from "./botao-google";
import { abriuCadastro, comecouCadastro, registrarCadastro } from "@/lib/pixel";

type Modo = "entrar" | "cadastro" | "esqueci";

const campo =
  "w-full rounded-lg border border-line bg-bg px-3.5 py-3 text-base text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none";

const ACOES = { entrar, cadastro: cadastrar, esqueci: esqueciSenha };

export function FormularioEntrar({
  modoInicial,
  proximo = "/painel",
  configurado = true,
  googleProprio = false,
}: {
  modoInicial: Modo;
  proximo?: string;
  configurado?: boolean;
  /** Login do Google pelo próprio site (botão nosso); sem a chave configurada, usa o botão oficial do Google. */
  googleProprio?: boolean;
}) {
  const [modo, setModo] = useState<Modo>(modoInicial);
  const [indoGoogle, setIndoGoogle] = useState(false);
  // Voltar do Google pelo botão "voltar" do navegador restaura a página da memória: destrava o botão.
  useEffect(() => {
    const destravar = () => setIndoGoogle(false);
    window.addEventListener("pageshow", destravar);
    return () => window.removeEventListener("pageshow", destravar);
  }, []);
  const [estado, acao, enviando] = useActionState<EstadoForm, FormData>(
    (anterior, form) => ACOES[modo](anterior, form),
    undefined,
  );
  // Conta nova criada pelo formulário: cadastro na Meta e no Google Ads, uma vez por conta.
  const cadastroNovo = estado?.cadastroNovo;
  useEffect(() => {
    if (cadastroNovo) registrarCadastro(cadastroNovo);
  }, [cadastroNovo]);
  // Etapas antes do cadastro (uma vez por visita): abriu a tela de "Criar conta".
  useEffect(() => {
    if (modo === "cadastro") abriuCadastro();
  }, [modo]);

  return (
    <div className="flex w-full max-w-[420px] flex-col gap-6 rounded-[14px] border border-line bg-surface p-7">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-bold tracking-tight">
          {modo === "cadastro" ? "Crie sua conta" : modo === "esqueci" ? "Esqueci minha senha" : "Entrar"}
        </h1>
        <p className="text-sm text-muted">
          {modo === "cadastro"
            ? "Seu primeiro simulado é grátis. Sem cartão, sem assinatura."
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

      {modo !== "esqueci" && (
        <>
          {googleProprio ? (
            <a
              href={`/auth/google/inicio?proximo=${encodeURIComponent(proximo)}`}
              onClick={() => {
                if (modo === "cadastro") comecouCadastro();
                setIndoGoogle(true);
              }}
              aria-disabled={indoGoogle || undefined}
              className={`${botaoClasses("secundario")} relative w-full ${indoGoogle ? "pointer-events-none" : ""}`}
            >
              <ConteudoBotao carregando={indoGoogle}>
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4">
                <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8Z" />
                <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z" />
                <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z" />
                <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9Z" />
              </svg>
              {modo === "cadastro" ? "Criar conta com Google" : "Entrar com Google"}
              </ConteudoBotao>
            </a>
          ) : (
          <BotaoGoogle
            proximo={proximo}
            cadastro={modo === "cadastro"}
            alternativa={
          <form action={entrarComGoogle}>
            <input type="hidden" name="proximo" value={proximo} />
            <BotaoEnvio className="w-full">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4">
                <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8Z" />
                <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z" />
                <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z" />
                <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9Z" />
              </svg>
              {modo === "cadastro" ? "Criar conta com Google" : "Entrar com Google"}
            </BotaoEnvio>
          </form>
            }
          />
          )}
          <div className="flex items-center gap-3 text-xs text-muted" aria-hidden="true">
            <span className="h-px flex-1 bg-line" />
            ou com e-mail
            <span className="h-px flex-1 bg-line" />
          </div>
        </>
      )}

      <form key={modo} action={acao} onInput={modo === "cadastro" ? comecouCadastro : undefined} className="flex flex-col gap-4">
        <input type="hidden" name="proximo" value={proximo} />
        {modo === "cadastro" && (
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Nome
            <Input name="nome" defaultValue={estado?.campos?.nome} required autoComplete="name" className={campo} />
          </label>
        )}
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          E-mail
          <Input name="email" type="email" defaultValue={estado?.campos?.email} required autoComplete="email" className={campo} />
        </label>
        {modo !== "esqueci" && (
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Senha
          <Input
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
              <Input name="whatsapp" type="tel" defaultValue={estado?.campos?.whatsapp} inputMode="tel" autoComplete="tel" placeholder="(11) 90000-0000" className={campo} />
            </label>
            <label className="flex items-start gap-2.5 text-sm text-muted">
              <Checkbox name="avisos" defaultChecked className="mt-0.5" />
              Quero receber aviso quando sair simulado novo do meu concurso.
            </label>
            <label className="flex items-start gap-2.5 text-sm text-muted">
              <Checkbox name="termos" required className="mt-0.5" />
              <span>
                Li e aceito os{" "}
                <a href="/termos" target="_blank" className="text-accent-text hover:underline">Termos de uso</a> e a{" "}
                <a href="/privacidade" target="_blank" className="text-accent-text hover:underline">Política de privacidade</a>.
              </span>
            </label>
          </>
        )}
        {estado?.erro && (
          <p role="alert" className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-sm text-danger">{estado.erro}</p>
        )}
        {estado?.aviso && (
          <p role="status" className="rounded-lg bg-ok-soft px-3.5 py-2.5 text-sm text-ok">{estado.aviso}</p>
        )}
        <Botao type="submit" tamanho="lg" carregando={enviando} className="mt-1">
          {modo === "cadastro"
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
      <p className="text-center text-xs text-muted">
        Ao entrar ou criar conta, inclusive com o Google, você aceita os{" "}
        <a href="/termos" className="text-accent-text hover:underline">Termos de uso</a> e a{" "}
        <a href="/privacidade" className="text-accent-text hover:underline">Política de privacidade</a>.
      </p>
      {!configurado && (
        <p className="text-center text-xs text-muted">Prévia: o login ainda não está ligado ao banco.</p>
      )}
    </div>
  );
}

/** Botão de envio que trava e mostra carregamento enquanto o formulário é enviado. */
function BotaoEnvio({ className, children }: { className?: string; children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <Botao type="submit" variante="secundario" className={className} carregando={pending}>
      {children}
    </Botao>
  );
}
