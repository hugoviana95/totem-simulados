import type { Metadata } from "next";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { Container } from "@/components/ui";
import { PACOTES } from "@/lib/dados";
import { Checkout } from "./checkout";

export const metadata: Metadata = { title: "Comprar créditos" };

async function CheckoutComPacote({ searchParams }: Pick<PageProps<"/comprar">, "searchParams">) {
  const { pacote } = await searchParams;
  const inicial = PACOTES.find((p) => p.id === pacote)?.id ?? PACOTES[0].id;
  return <Checkout pacoteInicial={inicial} />;
}

export default function ComprarPage({ searchParams }: PageProps<"/comprar">) {
  return (
    <>
      <AppHeader caminho={[{ rotulo: "Meu painel", href: "/painel" }, { rotulo: "Comprar créditos" }]} />
      <main>
        <Container className="flex flex-col gap-6 pt-10 pb-16">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[32px] font-bold tracking-tight">Comprar créditos</h1>
            <p className="text-muted">1 crédito libera 1 simulado. Créditos não vencem.</p>
          </div>
          <Suspense fallback={<Checkout pacoteInicial={PACOTES[0].id} />}>
            <CheckoutComPacote searchParams={searchParams} />
          </Suspense>
        </Container>
      </main>
    </>
  );
}
