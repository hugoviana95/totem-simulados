import { EsqueletoLista } from "@/components/carregando";
import type { Metadata } from "next";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import type { Passo } from "@/components/caminho";
import { Container } from "@/components/ui";
import { buscaDeSimulados } from "@/lib/busca-simulados";
import { BarrasCarreiras, BlocosOrgaos, SimuladosDoOrgao, resumoPorOrgao } from "./niveis";
import { AtalhoUltimoOrgao, LembrarOrgao } from "./ultimo-orgao";
import { SimuladosDaVaga } from "./vaga";
import { SiteFooter } from "@/components/site-header";
import { DestaqueExemplo } from "@/components/destaque-exemplo";

export const metadata: Metadata = { title: "Simulados" };

const RAIZ: Passo[] = [{ rotulo: "Meu painel", href: "/painel" }, { rotulo: "Simulados", href: "/simulados" }];

/**
 * Três níveis, pelo endereço:
 * - /simulados: uma barra por carreira (PM, Bombeiros, PC, Polícia Penal, PF, PRF);
 * - /simulados?carreira=pc: blocos com os órgãos da carreira (um por estado);
 * - /simulados?orgao=pcpe: os simulados do órgão, por edital e vaga.
 * /simulados?cargo=<id> (uma vaga só) continua funcionando.
 */
async function Conteudo({ searchParams }: Pick<PageProps<"/simulados">, "searchParams">) {
  const [params, { itens, carreiras, simuladoExemplo }] = await Promise.all([searchParams, buscaDeSimulados()]);
  const texto = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  const todosOrgaos = carreiras.flatMap((c) => c.orgaos.map((o) => ({ ...o, carreira: c })));
  const resumo = resumoPorOrgao(itens);

  const vaga = itens.find((i) => i.id === texto(params.cargo));
  if (vaga) {
    const o = todosOrgaos.find((x) => x.id === vaga.orgaoId);
    return (
      <Pagina
        caminho={[
          ...RAIZ,
          ...(o ? [{ rotulo: o.carreira.nome, href: `/simulados?carreira=${o.carreira.id}` }, { rotulo: o.sigla, href: `/simulados?orgao=${o.id}` }] : []),
          { rotulo: vaga.cargo },
        ]}
      >
        <SimuladosDaVaga vaga={vaga} />
      </Pagina>
    );
  }

  const orgao = todosOrgaos.find((x) => x.id === texto(params.orgao));
  if (orgao) {
    const doOrgao = itens.filter((i) => i.orgaoId === orgao.id);
    const deUmSo = orgao.carreira.orgaos.length === 1;
    return (
      <Pagina
        caminho={[...RAIZ, ...(deUmSo ? [] : [{ rotulo: orgao.carreira.nome, href: `/simulados?carreira=${orgao.carreira.id}` }]), { rotulo: orgao.sigla }]}
      >
        <LembrarOrgao id={orgao.id} />
        <SimuladosDoOrgao orgao={orgao} carreira={orgao.carreira} itens={doOrgao} />
      </Pagina>
    );
  }

  const carreira = carreiras.find((c) => c.id === texto(params.carreira));
  if (carreira) {
    return (
      <Pagina caminho={[...RAIZ, { rotulo: carreira.nome }]}>
        <BlocosOrgaos carreira={carreira} resumo={resumo} />
      </Pagina>
    );
  }

  return (
    <Pagina caminho={[RAIZ[0], { rotulo: "Simulados" }]}>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[32px] font-bold tracking-tight">Simulados</h1>
        <p className="text-muted">Escolha a carreira.</p>
      </div>
      <AtalhoUltimoOrgao orgaos={todosOrgaos} />
      {simuladoExemplo && <DestaqueExemplo simulado={simuladoExemplo.simulado} feito={simuladoExemplo.feito} />}
      {carreiras.length > 0 ? (
        <BarrasCarreiras carreiras={carreiras} resumo={resumo} />
      ) : (
        <p className="rounded-xl border border-dashed border-line p-5 text-sm text-muted">Estamos cadastrando as carreiras. Volte em breve.</p>
      )}
    </Pagina>
  );
}

function Pagina({ caminho, children }: { caminho: Passo[]; children: React.ReactNode }) {
  return (
    <>
      <AppHeader caminho={caminho} />
      <main>
        <Container className="flex flex-col gap-6 pt-10 pb-16">{children}</Container>
      </main>
      <SiteFooter />
    </>
  );
}

export default function SimuladosPage({ searchParams }: PageProps<"/simulados">) {
  return (
    <Suspense
      fallback={
        <Pagina caminho={[RAIZ[0], { rotulo: "Simulados" }]}>
          <EsqueletoLista linhas={4} />
        </Pagina>
      }
    >
      <Conteudo searchParams={searchParams} />
    </Suspense>
  );
}
