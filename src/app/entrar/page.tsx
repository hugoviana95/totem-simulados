import type { Metadata } from "next";
import { Suspense } from "react";
import { Caminho } from "@/components/caminho";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { googleProprioConfigurado } from "@/lib/google-oauth";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { FormularioEntrar } from "./formulario";
import { SiteFooter } from "@/components/site-header";

export const metadata: Metadata = { title: "Entrar", robots: { index: false, follow: true } };

async function Formulario({ searchParams }: Pick<PageProps<"/entrar">, "searchParams">) {
  const { cadastro, proximo, erro } = await searchParams;
  return (
    <div className="flex w-full max-w-[420px] flex-col gap-4">
      {erro === "link" && (
        <p role="alert" className="rounded-lg bg-warn-soft px-3.5 py-2.5 text-sm text-warn">
          Esse link expirou ou já foi usado. Entre com sua senha ou peça um link novo.
        </p>
      )}
      {erro === "google" && (
        <p role="alert" className="rounded-lg bg-warn-soft px-3.5 py-2.5 text-sm text-warn">
          Não foi possível entrar com o Google. Tente de novo ou use seu e-mail.
        </p>
      )}
      <FormularioEntrar
        modoInicial={cadastro ? "cadastro" : "entrar"}
        proximo={typeof proximo === "string" ? proximo : "/painel"}
        configurado={supabaseConfigurado}
        googleProprio={googleProprioConfigurado}
      />
    </div>
  );
}

export default function EntrarPage({ searchParams }: PageProps<"/entrar">) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-[1120px] items-center justify-between px-6 py-4">
        <Logo />
        <ThemeToggle />
      </header>
      <Caminho passos={[{ rotulo: "Início", href: "/" }, { rotulo: "Entrar ou criar conta" }]} />
      <main className="flex flex-1 items-center justify-center px-6 py-10">
        <Suspense fallback={<FormularioEntrar modoInicial="entrar" configurado={supabaseConfigurado} />}>
          <Formulario searchParams={searchParams} />
        </Suspense>
      </main>
      <SiteFooter semAviso />
    </div>
  );
}
