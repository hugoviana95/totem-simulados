import type { Metadata } from "next";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { botaoClasses, Cartao, Container } from "@/components/ui";
import { exigirAdmin } from "@/lib/auth";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { salvarHotmartGeral } from "./acoes";
import { TabelaSimulados, type Linha } from "./tabela";
import { EnviarSimulado } from "./enviar";

export const metadata: Metadata = { title: "Gerenciar simulados · Administração" };



async function ListaSimulados() {
  await exigirAdmin();
  const db = criarClienteAdmin();
  if (!db) return <p className="text-sm text-muted">Falta a SUPABASE_SECRET_KEY no servidor.</p>;
  const { data: linhas } = await db
    .from("simulados")
    .select("id, titulo, publicado, gratis, fase, exemplo, atualizado_em, cargos(nome), concursos(orgao_curto)")
    .order("atualizado_em", { ascending: false, nullsFirst: false });
  const lista = (linhas ?? []) as unknown as Linha[];

  return <TabelaSimulados lista={lista} />;
}

async function HotmartGeral() {
  await exigirAdmin();
  const db = criarClienteAdmin();
  if (!db) return null;
  const { data } = await db.from("configuracoes").select("chave, valor").in("chave", ["hotmart_produto", "hotmart_checkout"]);
  const valor = (c: string) => data?.find((l) => l.chave === c)?.valor ?? "";
  return (
    <Cartao className="p-5">
      <form action={salvarHotmartGeral} className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">Venda na Hotmart (todos os simulados pagos)</h2>
        <p className="text-sm text-muted">
          Um produto só para todos os simulados pagos. O link leva o código do simulado e a compra aprovada libera o simulado certo. Um simulado com produto próprio (na página de acessos) usa o dele.
        </p>
        <div className="flex flex-wrap gap-3">
          <label className="flex flex-[1_1_160px] flex-col gap-1 text-sm">
            ID do produto
            <input name="produto" defaultValue={valor("hotmart_produto")} placeholder="1234567" className="rounded-lg border border-line bg-bg px-3 py-2 text-sm" />
          </label>
          <label className="flex flex-[3_1_320px] flex-col gap-1 text-sm">
            Link do checkout
            <input name="checkout" type="url" defaultValue={valor("hotmart_checkout")} placeholder="https://pay.hotmart.com/..." className="rounded-lg border border-line bg-bg px-3 py-2 text-sm" />
          </label>
        </div>
        <div>
          <button type="submit" className={botaoClasses()}>
            Salvar
          </button>
        </div>
      </form>
    </Cartao>
  );
}

async function Conteudo() {
  await exigirAdmin();
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium tracking-[0.08em] text-muted uppercase">Administração</span>
        <h1 className="text-[32px] font-bold tracking-tight">Gerenciar simulados</h1>
        <p className="text-sm text-muted">
          Suba um simulado novo (JSON), publique ou despublique os que já existem e libere acesso para alunos. Se o simulado já existir, ele é atualizado (nada é apagado).
        </p>
      </div>
      <EnviarSimulado />
      <Suspense fallback={null}>
        <HotmartGeral />
      </Suspense>
      <h2 className="mt-4 text-xl font-semibold">Simulados no banco</h2>
      <p className="-mt-3 text-sm text-muted">Despublicar tira o simulado do site para todos, inclusive para quem já tem acesso, até você publicar de novo. Os acessos e as notas ficam guardados.</p>
      <Suspense fallback={<p className="text-sm text-muted">Carregando...</p>}>
        <ListaSimulados />
      </Suspense>
    </>
  );
}

export default function SubirSimuladoPage() {
  return (
    <>
      <AppHeader
        caminho={[
          { rotulo: "Meu painel", href: "/painel" },
          { rotulo: "Administração", href: "/admin" },
          { rotulo: "Gerenciar simulados" },
        ]}
      />
      <main>
        <Container className="flex flex-col gap-6 pt-10 pb-16">
          <Suspense fallback={<p className="text-sm text-muted">Carregando...</p>}>
            <Conteudo />
          </Suspense>
        </Container>
      </main>
    </>
  );
}
