import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { EDITAIS } from "@/lib/dados";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { FormularioEntrar } from "./formulario";

export const metadata: Metadata = { title: "Entrar" };

async function Formulario({ searchParams }: Pick<PageProps<"/entrar">, "searchParams">) {
  const { cadastro, edital, proximo, erro } = await searchParams;
  const e = EDITAIS.find((x) => x.id === edital);
  return (
    <div className="flex w-full max-w-[420px] flex-col gap-4">
      {erro === "link" && (
        <p role="alert" className="rounded-lg bg-warn-soft px-3.5 py-2.5 text-sm text-warn">
          Esse link expirou ou já foi usado. Entre com sua senha ou peça um link novo.
        </p>
      )}
      <FormularioEntrar
        modoInicial={cadastro ? "cadastro" : "entrar"}
        edital={e ? `${e.orgaoCurto} · ${e.cargo}` : undefined}
        editalId={e?.id}
        proximo={typeof proximo === "string" ? proximo : "/painel"}
        configurado={supabaseConfigurado}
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
      <main className="flex flex-1 items-center justify-center px-6 py-10">
        <Suspense fallback={<FormularioEntrar modoInicial="entrar" configurado={supabaseConfigurado} />}>
          <Formulario searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}
