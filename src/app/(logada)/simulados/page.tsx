import { EsqueletoLista } from "@/components/carregando";
import type { Metadata } from "next";
import { Suspense } from "react";
import type { Passo } from "@/components/caminho";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { CartoesCarreiras, ListaConcursos } from "@/components/carreiras";
import { Container } from "@/components/ui";
import { catalogo } from "@/lib/catalogo";
import { buscaDeSimulados } from "@/lib/busca-simulados";
import { SimuladosDoOrgao } from "./niveis";
import { LembrarOrgao } from "./ultimo-orgao";
import { SimuladosDaVaga } from "./vaga";

export const metadata: Metadata = {
  title: "Simulados por carreira",
  description: "Simulados para concursos de Polícia Militar, Bombeiros, Polícia Civil, Polícia Penal, Polícia Federal e PRF, com a data da prova de cada concurso.",
  alternates: { canonical: "/simulados" },
};

const RAIZ: Passo[] = [{ rotulo: "Meu painel", href: "/painel" }, { rotulo: "Simulados", href: "/simulados" }];

/**
 * Dois passos, pelo endereço (o voltar do navegador volta aos cartões):
 * - /simulados: só as fotos das carreiras, com a busca que acha o concurso direto;
 * - /simulados?carreira=pm: os concursos da carreira (bandeira, órgão · cargo, data da prova ou situação),
 *   cada um levando à página do concurso (/prova/<cargo>).
 * Links antigos /simulados?orgao=pcpe e /simulados?cargo=<id> continuam funcionando.
 */
async function Conteudo({ searchParams }: Pick<PageProps<"/simulados">, "searchParams">) {
  const params = await searchParams;
  const texto = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

  if (texto(params.cargo) || texto(params.orgao)) {
    const { itens, carreiras } = await buscaDeSimulados();
    const todosOrgaos = carreiras.flatMap((c) => c.orgaos.map((o) => ({ ...o, carreira: c })));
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
      return (
        <Pagina caminho={[...RAIZ, { rotulo: orgao.sigla }]}>
          <LembrarOrgao id={orgao.id} />
          <SimuladosDoOrgao orgao={orgao} carreira={orgao.carreira} itens={itens.filter((i) => i.orgaoId === orgao.id)} />
        </Pagina>
      );
    }
  }

  const cat = await catalogo();
  const { carreiras } = cat;
  // Bandeira: concurso sem UF (pré-edital) usa a do órgão.
  const ufOrgao = new Map(carreiras.flatMap((c) => c.orgaos.map((o) => [o.id, o.uf] as const)));
  const editais = cat.editais.map((e) => (e.uf ? e : { ...e, uf: (e.orgaoId && ufOrgao.get(e.orgaoId)) || "" }));
  const doCarreira = (c: (typeof carreiras)[number]) => {
    const ids = new Set(c.orgaos.map((o) => o.id));
    return editais.filter((e) => e.orgaoId && ids.has(e.orgaoId));
  };

  const carreira = carreiras.find((c) => c.id === texto(params.carreira));
  if (carreira) {
    return (
      <Pagina caminho={[...RAIZ, { rotulo: carreira.nome }]}>
        <div className="flex flex-col gap-2">
          <Link href="/simulados" className="-ml-1 inline-flex items-center gap-1 self-start text-sm text-muted hover:text-fg">
            <ChevronLeft aria-hidden="true" className="size-4" />
            Todas as carreiras
          </Link>
          <h1 className="text-[32px] leading-tight font-bold tracking-tight">{carreira.nome}</h1>
        </div>
        <div className="max-w-[880px]">
          <ListaConcursos lista={doCarreira(carreira)} vazio={`Ainda não há concurso de ${carreira.nome} no site. Assim que sair um, ele aparece aqui.`} />
        </div>
      </Pagina>
    );
  }

  return (
    <Pagina caminho={[RAIZ[0], { rotulo: "Simulados" }]}>
      {carreiras.length > 0 ? (
        <div className="flex max-w-[1000px] flex-col gap-6">
          <CartoesCarreiras carreiras={carreiras.map((c) => ({ id: c.id, nome: c.nome, qtd: doCarreira(c).length }))} editais={editais} />
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-line p-5 text-sm text-muted">Estamos cadastrando as carreiras. Volte em breve.</p>
      )}
    </Pagina>
  );
}

function Pagina({ children }: { caminho: Passo[]; children: React.ReactNode }) {
  return (
    <>
      <main>
        <Container className="flex flex-col gap-6 pt-10 pb-16">{children}</Container>
      </main>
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
