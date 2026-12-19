import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { Container } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { cliente, temAcesso } from "@/lib/banco";
import { catalogo } from "@/lib/catalogo";
import { getSimulado } from "@/lib/dados";
import { Checkout } from "./checkout";
import { linkHotmart } from "@/lib/hotmart";
import { SiteFooter } from "@/components/site-header";
import { EMAIL_CONTATO } from "@/lib/contato";

export const metadata: Metadata = { title: "Comprar simulado" };

/** Compra do acesso a um simulado: /comprar?simulado=<id>. */
async function CheckoutDoSimulado({ searchParams }: Pick<PageProps<"/comprar">, "searchParams">) {
  const [{ simulado: param }, { simulados }] = await Promise.all([searchParams, catalogo()]);
  const id = typeof param === "string" ? param : "";
  const db = await cliente();
  // Com banco, o simulado e o preço vêm do catálogo; sem banco (prévia), dos dados de exemplo.
  const simulado = db ? simulados.find((s) => s.id === id) : getSimulado(id);

  if (!simulado || simulado.status === "em-breve" || simulado.preco == null) {
    return (
      <p className="text-muted">
        Escolha o simulado que quer comprar em{" "}
        <Link href="/simulados" className="text-accent-text underline">
          Simulados
        </Link>
        .
      </p>
    );
  }
  if (simulado.status === "gratis") redirect(`/simulados/${simulado.id}`);
  const link: string | null = null;
  if (db) {
    const usuario = await exigirUsuario(`/comprar?simulado=${simulado.id}`);
    if (await temAcesso(db, usuario.id, simulado.id)) redirect(`/simulados/${simulado.id}`);
    const checkout = await linkHotmart(simulado.id);
    if (checkout) {
      const url = new URL(checkout);
      url.searchParams.set("email", usuario.email);
      url.searchParams.set("sck", simulado.id);
      url.searchParams.set("xcod", simulado.id);
      redirect(url.toString()); // vai direto ao checkout da Hotmart
    }
  }

  return (
    <Checkout
      link={link}
      simulado={{
        id: simulado.id,
        nome: `${simulado.concursoCurto} · ${simulado.titulo}`,
        detalhe: [simulado.banca, `${simulado.materias.reduce((a, m) => a + m.questoes, 0)} questões`].filter(Boolean).join(" · "),
        preco: simulado.preco,
      }}
    />
  );
}

export default function ComprarPage({ searchParams }: PageProps<"/comprar">) {
  return (
    <>
      <AppHeader caminho={[{ rotulo: "Meu painel", href: "/painel" }, { rotulo: "Comprar simulado" }]} />
      <main>
        <Container className="flex flex-col gap-6 pt-10 pb-16">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[32px] font-bold tracking-tight">Comprar simulado</h1>
            <p className="text-muted">Pague uma vez e o simulado fica na sua conta. Refaça quantas vezes quiser.</p>
            <p className="text-sm text-muted">
              Dúvidas sobre o pagamento?{" "}
              <a href={`mailto:${EMAIL_CONTATO}`} className="text-accent-text hover:underline">
                {EMAIL_CONTATO}
              </a>
            </p>
          </div>
          <Suspense fallback={<p className="text-muted">Carregando…</p>}>
            <CheckoutDoSimulado searchParams={searchParams} />
          </Suspense>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
