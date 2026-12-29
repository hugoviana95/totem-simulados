import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Cartao, Container, Etiqueta } from "@/components/ui";
import { catalogo } from "@/lib/catalogo";
import { bancasComSimulado } from "@/lib/bancas";

export const metadata: Metadata = {
  title: "Concursos com simulado",
  description: "Lista de concursos públicos com simulados no estilo da banca: polícias, bombeiros e outras carreiras, com data da prova e banca.",
  alternates: { canonical: "/concursos" },
};

/** Índice público de todos os concursos/cargos do catálogo, com link para a página de cada um. */
export default async function ConcursosPage() {
  const [{ editais }, bancas] = await Promise.all([catalogo(), bancasComSimulado()]);
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main>
        <Container className="flex flex-col gap-6 pt-10 pb-16">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[32px] font-bold tracking-tight">Concursos com simulado</h1>
            <p className="text-muted">Escolha o concurso para ver os simulados, as matérias e a nota de corte da última prova.</p>
          </div>
          {bancas.length > 0 && (
            <nav aria-label="Simulados por banca" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="text-muted">Simulados por banca:</span>
              {bancas.map((b) => (
                <Link key={b.id} href={`/bancas/${b.id}`} className="font-medium hover:underline">
                  {b.nome}
                </Link>
              ))}
            </nav>
          )}
          <Cartao>
            <ul>
              {editais.map((e, i) => (
                <li key={e.id} className={i ? "border-t border-line" : ""}>
                  <Link href={`/concursos/${e.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-line">
                    <span className="flex flex-col gap-0.5">
                      <span className="font-medium">
                        {e.orgaoCurto} · {e.cargo}
                      </span>
                      <span className="text-sm text-muted">
                        {[e.banca, e.uf, `prova ${e.dataProva}`].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    {e.simulados.length > 0 ? (
                      <span className="text-sm text-muted tabular-nums">
                        {e.simulados.length} {e.simulados.length === 1 ? "simulado" : "simulados"}
                      </span>
                    ) : (
                      <Etiqueta tom="warn">EM BREVE</Etiqueta>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </Cartao>
        </Container>
      </main>
      <SiteFooter />
    </div>
  );
}
