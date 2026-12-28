import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CompartilharResultado, PRINCIPAL } from "@/components/compartilhar-resultado";
import { Badge } from "@/components/shadcn/badge";
import { botaoClasses, Container } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { formatarPreco } from "@/lib/dados";
import { dadosDoFim, proximoSimulado, type Fim } from "@/lib/fim-simulado";
import { cotarPacote } from "@/lib/pacotes";
import { criarClienteAdmin } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Simulado entregue", robots: { index: false } };

/** Barra da nota contra o mínimo do edital. */
function Barra({ e }: { e: NonNullable<Fim["etiqueta"]> }) {
  const pct = (v: number) => `${Math.min(100, Math.max(0, (v / e.max) * 100))}%`;
  const fmt = (v: number) => v.toLocaleString("pt-BR");
  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative h-2 rounded-full bg-line">
        <span className={`block h-full rounded-full ${e.aprovado ? "bg-ok" : "bg-warn"}`} style={{ width: pct(e.pontos) }} />
        <span aria-hidden="true" className="absolute -top-1 h-4 w-0.5 bg-fg" style={{ left: pct(e.minimo) }} />
      </div>
      <div className="flex justify-between text-xs text-muted tabular-nums">
        {e.aprovado ? (
          <>
            <span>mínimo {fmt(e.minimo)}</span>
            <span>sua nota {fmt(e.pontos)}</span>
          </>
        ) : (
          <>
            <span>sua nota {fmt(e.pontos)}</span>
            <span>mínimo {fmt(e.minimo)}</span>
          </>
        )}
      </div>
    </div>
  );
}

const linkFraco = "text-sm text-muted underline underline-offset-4 hover:text-fg";
const blocoDireita = "flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 sm:p-6";

/**
 * Abaixo do mínimo: "Liberar o próximo simulado" leva ao próximo simulado do concurso (pedido do Hugo, 28/12),
 * na compra se o aluno ainda não tem; se já tem, à lista de simulados (sem abrir a prova). Sem próximo, null (fica o "Refazer").
 */
async function destinoTentarMais(usuarioId: string, fim: Fim) {
  const prox = fim.cargoId ? await proximoSimulado(fim.cargoId, fim.simulado.id) : null;
  if (!prox) return null;
  const admin = criarClienteAdmin();
  const { data: acesso } = admin
    ? await admin.from("acessos").select("simulado_id").eq("usuario_id", usuarioId).eq("simulado_id", prox.id).maybeSingle()
    : { data: null };
  // Já tem ou é grátis: não há nada a liberar, e quem acabou uma prova não começa outra na hora: vai à lista.
  return acesso || prox.preco == null
    ? { href: "/painel/simulados", texto: "Ver meus simulados" }
    : { href: `/comprar?simulado=${prox.id}`, texto: "Liberar o próximo simulado" };
}

async function ProximoPasso({ usuarioId, fim }: { usuarioId: string; fim: Fim }) {
  const prox = fim.cargoId ? await proximoSimulado(fim.cargoId, fim.simulado.id) : null;
  if (!prox || !fim.cargoId) {
    return (
      <section className={blocoDireita} aria-labelledby="proximo">
        <p className="text-xs font-medium tracking-[0.08em] text-muted uppercase">Próximo passo</p>
        <h2 id="proximo" className="font-semibold">Revise os erros que sobraram. São os pontos que ainda faltam.</h2>
        <Link href="/caderno" className={`${botaoClasses("secundario", "lg")} w-full justify-start!`}>
          Abrir o caderno de erros
        </Link>
      </section>
    );
  }
  const questoes = prox.materias.reduce((t, m) => t + m.questoes, 0);
  const cotacao = await cotarPacote(usuarioId, fim.cargoId);
  const pacote = cotacao?.pacote ?? null;
  const admin = criarClienteAdmin();
  const { data: acessoProx } = admin
    ? await admin.from("acessos").select("simulado_id").eq("usuario_id", usuarioId).eq("simulado_id", prox.id).maybeSingle()
    : { data: null };
  const temProx = Boolean(acessoProx);
  const economia = pacote && cotacao ? pacote.somaCentavos - cotacao.precoCentavos : 0;
  const opcao = `${botaoClasses("secundario", "lg")} h-auto min-h-12 w-full justify-between! gap-3 py-3 text-left whitespace-normal`;
  return (
    <section className={blocoDireita} aria-labelledby="proximo">
      <div className="flex flex-col gap-1">
        <p className="text-xs font-medium tracking-[0.08em] text-muted uppercase">Próximo passo</p>
        <h2 id="proximo" className="font-semibold">
          {prox.titulo}: {questoes} questões inéditas
        </h2>
        <p className="text-sm text-muted">Veja se a nota se mantém.</p>
      </div>
      {temProx ? (
        <Link href={`/simulados/${prox.id}`} className={opcao}>
          Começar o {prox.titulo}
        </Link>
      ) : (
        <div className="flex flex-col gap-2">
          {pacote && cotacao && (
            <Link href={`/comprar?pacote=${pacote.cargoId}&fase=${pacote.fase}`} className={`${opcao} border-muted`}>
              <span>
                Levar os {pacote.simulados.length} · <span className="tabular-nums">{formatarPreco(cotacao.precoCentavos / 100)}</span>
              </span>
              {economia > 0 && (
                <Badge className="flex-none bg-tag-soft text-tag">{cotacao!.precoCentavos === pacote!.precoCentavos ? `${pacote!.descontoPct}% de desconto` : `economize ${formatarPreco(economia / 100).replace(",00", "")}`}</Badge>
              )}
            </Link>
          )}
          {prox.preco != null && (
            <Link href={`/comprar?simulado=${prox.id}`} className={opcao}>
              <span>
                Só o {prox.titulo} · <span className="tabular-nums">{formatarPreco(prox.preco)}</span>
              </span>
            </Link>
          )}
        </div>
      )}
    </section>
  );
}

async function Conteudo({ params }: { params: PageProps<"/simulados/[id]/fim">["params"] }) {
  const { id } = await params;
  const usuario = await exigirUsuario(`/simulados/${id}/fim`);
  const fim = await dadosDoFim(usuario.id, id);
  if (!fim?.etiqueta) redirect(`/simulados/${id}/resultado`);
  const e = fim.etiqueta;
  const fmt = (v: number) => v.toLocaleString("pt-BR");
  const diferenca = e.pontos - e.minimo;
  const paraCaderno = fim.erros + fim.emBranco;
  const tentarMais = e.aprovado ? null : await destinoTentarMais(usuario.id, fim);

  const apoio = e.aprovado ? (
    diferenca > 0 ? (
      <>
        Você fez <strong className="text-fg">{fmt(e.pontos)} de {fmt(e.max)}</strong>, {fmt(diferenca)} {diferenca === 1 ? "ponto" : "pontos"} acima do mínimo do edital.
      </>
    ) : (
      <>
        Você fez <strong className="text-fg">{fmt(e.pontos)} de {fmt(e.max)}</strong>, exatamente o mínimo do edital. Dá para abrir vantagem.
      </>
    )
  ) : diferenca < 0 ? (
    <>
      Você fez <strong className="text-fg">{fmt(e.pontos)} de {fmt(e.max)}</strong>. Faltaram {fmt(-diferenca)} {diferenca === -1 ? "ponto" : "pontos"} para o mínimo do edital. Hoje isso não custou nada. Na prova, custa a vaga.
    </>
  ) : (
    <>
      Você fez <strong className="text-fg">{fmt(e.pontos)} de {fmt(e.max)}</strong>, mas não atingiu o mínimo de uma das partes da prova. Hoje isso não custou nada. Na prova, custa a vaga.
    </>
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-8">
      <div className="flex min-w-0 flex-col gap-4">
        <p className="text-xs font-medium tracking-[0.08em] text-muted uppercase">{fim.simulado.titulo} · entregue</p>
        <Badge variant="outline" className={`w-fit ${e.aprovado ? "border-ok/40 bg-ok-soft text-ok" : "border-warn/40 bg-warn-soft text-warn"}`}>
          {e.aprovado ? "Acima do mínimo do edital" : "Abaixo do mínimo do edital"}
        </Badge>
        <h1 className="text-[28px] leading-[1.15] font-bold tracking-tight lg:text-[36px]">
          {e.aprovado ? (
            <>
              <span aria-hidden="true">🎉 </span>Mandou bem. Prove que não foi sorte.
            </>
          ) : (
            "Melhor errar aqui do que na prova."
          )}
        </h1>
        <p className="text-base text-muted">{apoio}</p>
        <Barra e={e} />

        {!e.aprovado && paraCaderno > 0 && (
          <div className={`${blocoDireita} lg:hidden`}>
            <h2 className="font-semibold">
              {paraCaderno} {paraCaderno === 1 ? "questão foi" : "questões foram"} para o seu caderno de erros
            </h2>
            <p className="text-sm text-muted">Anote a regra certa e revise em 24 horas, 7 dias e 30 dias.</p>
          </div>
        )}

        <div className="mt-1 flex flex-col gap-3">
          {e.aprovado ? (
            <CompartilharResultado simuladoId={fim.simulado.id} notaInicial gatilho="principal" texto="Compartilhar no Instagram" />
          ) : (
            <>
              <Link href={paraCaderno > 0 ? "/caderno" : `/simulados/${fim.simulado.id}/resultado`} className={PRINCIPAL}>
                Revisar meus erros
              </Link>
              {tentarMais ? (
                <Link
                  href={tentarMais.href}
                  className={`${botaoClasses("secundario", "lg")} h-auto min-h-10 w-full py-2 text-center whitespace-normal sm:min-h-11`}
                >
                  {tentarMais.texto}
                </Link>
              ) : (
                <Link href={`/simulados/${fim.simulado.id}`} className={`${botaoClasses("secundario", "lg")} w-full`}>
                  Refazer o {fim.simulado.titulo} depois de revisar
                </Link>
              )}
            </>
          )}
        </div>

        {e.aprovado && (
          <div className="lg:hidden">
            <Suspense fallback={null}>
              <ProximoPasso usuarioId={usuario.id} fim={fim} />
            </Suspense>
          </div>
        )}

        <div className="flex flex-col items-center gap-3 lg:items-start">
          <Link href={`/simulados/${fim.simulado.id}/resultado`} className={linkFraco}>
            Ver resultado completo
          </Link>
          {!e.aprovado && <CompartilharResultado simuladoId={fim.simulado.id} notaInicial={false} gatilho="link" texto="Compartilhar sem a nota" />}
        </div>
      </div>

      <div className="hidden min-w-0 lg:block">
        {e.aprovado ? (
          <Suspense fallback={null}>
            <ProximoPasso usuarioId={usuario.id} fim={fim} />
          </Suspense>
        ) : paraCaderno > 0 ? (
          <section className={blocoDireita} aria-labelledby="caderno">
            <div className="flex flex-col gap-1">
              <h2 id="caderno" className="font-semibold">
                {paraCaderno} {paraCaderno === 1 ? "questão foi" : "questões foram"} para o seu caderno de erros
              </h2>
              <p className="text-sm text-muted">Anote a regra certa e revise em 24 horas, 7 dias e 30 dias.</p>
            </div>
            <ol className="flex flex-col">
              {[
                ["Primeira revisão", "em 24 horas"],
                ["Segunda revisão", "em 7 dias"],
                ["Terceira revisão", "em 30 dias"],
              ].map(([nome, quando], i) => (
                <li key={nome} className="flex items-center gap-3 border-t border-line py-3 text-sm">
                  <span className="flex size-6 flex-none items-center justify-center rounded-full border border-line text-xs text-muted tabular-nums">{i + 1}</span>
                  <span className="flex-1">{nome}</span>
                  <span className="text-muted">{quando}</span>
                </li>
              ))}
            </ol>
          </section>
        ) : null}
      </div>
    </div>
  );
}

/** Primeira tela depois de entregar: etiqueta pelo mínimo do edital, próximo passo e compartilhar. */
export default function FimPage({ params }: PageProps<"/simulados/[id]/fim">) {
  return (
    <main>
      <Container className="max-w-[1040px] pt-10 pb-16">
        <Suspense fallback={<p className="text-muted">Carregando…</p>}>
          <Conteudo params={params} />
        </Suspense>
      </Container>
    </main>
  );
}
