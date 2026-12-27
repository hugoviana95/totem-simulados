import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Container } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { cliente, temAcesso } from "@/lib/banco";
import { catalogo } from "@/lib/catalogo";
import { getSimulado } from "@/lib/dados";
import { Checkout } from "./checkout";
import { mercadoPagoConfigurado } from "@/lib/mercadopago";
import { EMAIL_CONTATO } from "@/lib/contato";
import { cotarPacote } from "@/lib/pacotes";
import { OfertaPacote } from "@/components/oferta-pacote";
import { formatarPreco, type FaseEdital } from "@/lib/dados";

export const metadata: Metadata = { title: "Comprar simulado" };

/** Compra do acesso a um simulado: /comprar?simulado=<id>. */
const reais = (c: number) => c / 100;

/** Compra do pacote: /comprar?pacote=<cargo>&fase=pre-edital|pos-edital. O preço é o do servidor, para esta conta. */
async function CheckoutDoPacote({ cargo, fase }: { cargo: string; fase: FaseEdital }) {
  const usuario = await exigirUsuario(`/comprar?pacote=${cargo}&fase=${fase}`);
  const [{ editais }, cotacao] = await Promise.all([catalogo(), cotarPacote(usuario.id, cargo, fase)]);
  const edital = editais.find((e) => e.id === cargo);
  if (!edital || !cotacao) {
    return (
      <p className="text-muted">
        Este pacote não está à venda para a sua conta (ou você já tem todos os simulados dele). Veja os seus em{" "}
        <Link href="/painel/simulados" className="text-accent-text underline">
          Meus simulados
        </Link>
        .
      </p>
    );
  }
  const { pacote } = cotacao;
  const nomeFase = fase === "pre-edital" ? "pré-edital" : "pós-edital";
  const linhas = [{ nome: `${pacote.simulados.length} simulados avulsos`, valor: reais(pacote.somaCentavos) }];
  const base = cotacao.precoCentavos + cotacao.abatidoCentavos;
  if (base < pacote.somaCentavos)
    linhas.push({ nome: cotacao.temPacotePre ? "Desconto de quem tem o pacote pré-edital" : "Desconto do pacote", valor: -reais(pacote.somaCentavos - base) });
  if (cotacao.abatidoCentavos) linhas.push({ nome: "Já pago em simulados avulsos deste pacote", valor: -reais(cotacao.abatidoCentavos) });
  const tem = new Set(cotacao.jaTem);
  const avulso = pacote.simulados.find((s) => !tem.has(s.id));
  return (
    <>
    <Checkout
      disponivel={mercadoPagoConfigurado()}
      compra={{ tipo: "pacote", cargo, fase }}
      item={{
        chave: `pacote:${cargo}:${fase}`,
        titulo: "Pacote",
        nome: `${edital.orgaoCurto} ${edital.cargo} · Pacote ${nomeFase}`,
        detalhe: `${pacote.simulados.length} simulados${edital.banca ? ` · ${edital.banca}` : ""}`,
        preco: reais(cotacao.precoCentavos),
        destino: "/painel/simulados",
        linhas,
        inclui: pacote.simulados.map((s) => `${s.titulo}${tem.has(s.id) ? " (você já tem)" : ""}`),
        aviso:
          fase === "pre-edital"
            ? "Feito com base no último concurso. Quando o edital novo sair, este pacote deixa de ser vendido e você continua com acesso a ele. O pacote pós-edital é uma compra à parte, com desconto para quem tem o pré."
            : undefined,
      }}
    />
    {avulso && (
      <p className="text-sm text-muted">
        Prefere comprar um só?{" "}
        <Link href={`/comprar?simulado=${avulso.id}`} className="font-medium text-accent-text hover:underline">
          {avulso.titulo} por {formatarPreco(avulso.precoCentavos / 100)}
        </Link>
      </p>
    )}
    </>
  );
}

async function CheckoutDoSimulado({ searchParams }: Pick<PageProps<"/comprar">, "searchParams">) {
  const [{ simulado: param, pacote, fase }, { simulados, editais }] = await Promise.all([searchParams, catalogo()]);
  if (typeof pacote === "string" && (fase === "pre-edital" || fase === "pos-edital")) return <CheckoutDoPacote cargo={pacote} fase={fase} />;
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
  if (db) {
    const usuario = await exigirUsuario(`/comprar?simulado=${simulado.id}`);
    if (await temAcesso(db, usuario.id, simulado.id)) redirect(`/simulados/${simulado.id}`);
  }

  const cargo = editais.find((e) => e.simulados.includes(simulado.id))?.id;
  return (
    <>
      <Checkout
        disponivel={mercadoPagoConfigurado()}
        compra={{ tipo: "simulado", id: simulado.id }}
      item={{
        chave: simulado.id,
        titulo: "Simulado",
        destino: `/simulados/${simulado.id}`,
        nome: `${simulado.concursoCurto} · ${simulado.titulo}`,
        detalhe: [simulado.banca, `${simulado.materias.reduce((a, m) => a + m.questoes, 0)} questões`].filter(Boolean).join(" · "),
        preco: simulado.preco,
      }}
      />
      {cargo && <OfertaPacote cargoId={cargo} titulo="Ou leve o pacote" semAvulso />}
    </>
  );
}

export default function ComprarPage({ searchParams }: PageProps<"/comprar">) {
  return (
    <>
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
    </>
  );
}
