import type { Metadata } from "next";
import { Caminho } from "@/components/caminho";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { FormularioRedefinir } from "./formulario";
import { SiteFooter } from "@/components/site-header";

export const metadata: Metadata = { title: "Criar senha nova", robots: { index: false } };

export default function RedefinirSenhaPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-[1120px] items-center justify-between px-6 py-4">
        <Logo />
        <ThemeToggle />
      </header>
      <Caminho passos={[{ rotulo: "Início", href: "/" }, { rotulo: "Criar senha nova" }]} />
      <main className="flex flex-1 items-center justify-center px-6 py-10">
        <FormularioRedefinir />
      </main>
      <SiteFooter />
    </div>
  );
}
