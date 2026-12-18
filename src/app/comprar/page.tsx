import type { Metadata } from "next";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { Container } from "@/components/ui";
import { catalogo } from "@/lib/catalogo";
import { Checkout } from "./checkout";

export const metadata: Metadata = { title: "Comprar créditos" };

async function CheckoutComPacote({ searchParams }: Pick<PageProps<"/comprar">, "searchParams">) {
  const [{ pacote }, { pacotes }] = await Promise.all([searchParams, catalogo()]);
  // Pacotes e preços vêm da tabela `pacotes` do banco; sem preço, o pacote aparece mas não pode ser escolhido.
  const venda = pacotes.filter((p) => p.preco != null);
  if (venda.length === 0) {
    return <p className="text-muted">Nenhum pacote à venda no momento.</p>;
  }
  const inicial = venda.find((p) => p.id === pacote)?.id ?? venda[0].id;
  return <Checkout pacotes={pacotes} pacoteInicial={inicial} />;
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
          <Suspense fallback={<p className="text-muted">Carregando pacotes…</p>}>
            <CheckoutComPacote searchParams={searchParams} />
          </Suspense>
        </Container>
      </main>
    </>
  );
}
