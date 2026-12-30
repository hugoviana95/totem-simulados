import Link from "next/link";
import { textoInscricoes } from "@/lib/dados";
import { dataBR, faseAtual, proximoEvento, type ConcursoCronograma, type Evento } from "@/lib/cronograma";
import type { Noticia } from "@/lib/noticias";
import { SITE_NOME, SITE_URL } from "@/lib/site";
import { LegendaCronograma, LinhaCronograma, textoFaltam } from "./cronograma";
import { CartaoNoticia } from "./cartao-noticia";
import { botaoClasses, Cartao } from "./ui";

/** O concurso já tem simulado publicado? Sem simulado, o botão vira "Avise-me quando sair". */
const temSimulado = (c: ConcursoCronograma) => c.cargos.some((x) => x.simulados.length > 0);
const AVISE = `/entrar?cadastro=1&proximo=${encodeURIComponent("/painel")}`;

/** Botão do simulado do concurso, ou "Avise-me quando sair" quando ainda não há simulado. */
function BotaoSimulado({ c, texto }: { c: ConcursoCronograma; texto: string }) {
  return temSimulado(c) ? (
    <Link href={`/prova/${c.cargos[0].id}`} className={botaoClasses("secundario")}>
      {texto}
    </Link>
  ) : (
    <Link href={AVISE} className={botaoClasses("secundario")}>
      Avise-me quando sair
    </Link>
  );
}

/** Título do concurso no cronograma: "PM SP 2027". */
export const nomeConcurso = (c: ConcursoCronograma) => [c.orgaoCurto, c.ano].filter(Boolean).join(" ");

/** Texto curto do topo (para o Google e para quem chega): cargos, banca, prova e inscrições. */
function resumo(c: ConcursoCronograma) {
  const e = c.cargos[0];
  const cargos = c.cargos.map((x) => x.cargo);
  const lista = cargos.length > 1 ? `${cargos.slice(0, -1).join(", ")} e ${cargos.at(-1)}` : cargos[0];
  const partes = [
    `Concurso ${c.orgao} para ${lista}${e.banca ? `, com banca ${e.banca}` : ""}.`,
    e.dataProva && e.dataProva !== "a definir" ? `Prova marcada para ${e.dataProva}.` : "Data da prova ainda não definida.",
    (() => {
      const t = textoInscricoes(e);
      return t ? `${t.charAt(0).toUpperCase()}${t.slice(1)}.` : null;
    })(),
  ];
  return partes.filter(Boolean).join(" ");
}

/** JSON-LD Event para prova e inscrições com data marcada (previsões ficam de fora). */
function jsonLdEventos(c: ConcursoCronograma, eventos: Evento[]) {
  return eventos
    .filter((e) => e.situacao === "marcado" && e.publicado && (e.tipo === "prova" || e.tipo.startsWith("inscricao")))
    .map((e) => ({
      "@context": "https://schema.org",
      "@type": "Event",
      name: `${e.titulo} · concurso ${nomeConcurso(c)}`,
      startDate: e.data,
      endDate: e.dataFim ?? e.data,
      image: `${SITE_URL}/opengraph-image`,
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: e.tipo === "prova" ? "https://schema.org/OfflineEventAttendanceMode" : "https://schema.org/OnlineEventAttendanceMode",
      location:
        e.tipo === "prova"
          ? { "@type": "Place", name: c.orgao, address: { "@type": "PostalAddress", addressRegion: c.cargos[0].uf || undefined, addressCountry: "BR" } }
          : { "@type": "VirtualLocation", url: e.fonteUrl },
      organizer: { "@type": "Organization", name: c.orgao },
      url: e.fonteUrl,
      description: `Cronograma do concurso ${nomeConcurso(c)} no ${SITE_NOME}.`,
    }));
}

export function SemEventos({ c }: { c: ConcursoCronograma }) {
  return (
    <div className="flex max-w-[880px] flex-col gap-3 rounded-xl border border-dashed border-line p-6 sm:p-8">
      <h2 className="text-lg font-semibold">Ainda não há datas do concurso {c.orgaoCurto}</h2>
      <p className="max-w-[60ch] text-muted">
        Publicamos só o que sai nos sites oficiais do órgão e da banca, ou na imprensa, sempre com a fonte.
        {temSimulado(c) ? " Enquanto isso, você pode treinar com o simulado grátis." : " O simulado deste concurso está em desenvolvimento."}
      </p>
      <div className="flex flex-wrap gap-3 pt-1">
        <Link href="/noticias?concurso=todos" className={botaoClasses("secundario")}>
          Ver o cronograma de todos
        </Link>
        <BotaoSimulado c={c} texto={`Fazer simulado da ${c.orgaoCurto}`} />
      </div>
    </div>
  );
}

/** Corpo do cronograma de um concurso: fase atual, resumo, linha do tempo, simulado, guias e notícias. */
export function CronogramaConcurso({ c, eventos, hoje, noticias }: { c: ConcursoCronograma; eventos: Evento[]; hoje: string; noticias: Noticia[] }) {
  const proximo = proximoEvento(eventos, hoje);
  const ld = jsonLdEventos(c, eventos);
  return (
    <>
      {ld.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />}
      <p className="max-w-[880px]">{resumo(c)}</p>

      {eventos.length ? (
        <>
          <Cartao className="grid max-w-[880px] gap-5 p-6 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium tracking-[0.08em] text-muted uppercase">Fase atual</span>
              <span className="text-lg font-semibold">{faseAtual(eventos, hoje)}</span>
            </div>
            {proximo && (
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium tracking-[0.08em] text-muted uppercase">Próximo passo</span>
                <span className="text-lg font-semibold">
                  {proximo.titulo}
                  {proximo.precisao === "dia" && <span className="tabular-nums">, {dataBR(proximo.data)}</span>}
                </span>
                <span className="text-sm text-muted tabular-nums">{textoFaltam(hoje, proximo.data)}</span>
              </div>
            )}
          </Cartao>
          <LegendaCronograma />
          <LinhaCronograma eventos={eventos} hoje={hoje} />
        </>
      ) : (
        <SemEventos c={c} />
      )}

      <div className="flex flex-wrap gap-3">
        <BotaoSimulado c={c} texto={`Fazer simulado grátis da ${c.orgaoCurto}`} />
        {c.cargos.map((e) => (
          <Link key={e.id} href={`/concursos/${e.id}`} className={`${botaoClasses("secundario")} h-auto! min-h-9 max-w-full py-2 whitespace-normal!`}>
            Guia do concurso: {e.cargo}
          </Link>
        ))}
      </div>

      {noticias.length > 0 && (
        <section aria-labelledby="noticias-concurso" className="flex max-w-[880px] flex-col gap-4 pt-4">
          <h2 id="noticias-concurso" className="text-xl font-semibold">
            Notícias do concurso {c.orgaoCurto}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {noticias.map((n) => (
              <li key={n.slug}>
                <CartaoNoticia n={n} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
