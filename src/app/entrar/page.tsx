import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { EDITAIS } from "@/lib/dados";
import { FormularioEntrar } from "./formulario";

export const metadata: Metadata = { title: "Entrar" };

async function Formulario({ searchParams }: Pick<PageProps<"/entrar">, "searchParams">) {
  const { cadastro, edital } = await searchParams;
  const e = EDITAIS.find((x) => x.id === edital);
  return (
    <FormularioEntrar
      modoInicial={cadastro ? "cadastro" : "entrar"}
      edital={e ? `${e.orgaoCurto} · ${e.cargo}` : undefined}
    />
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
        <Suspense fallback={<FormularioEntrar modoInicial="entrar" />}>
          <Formulario searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}
